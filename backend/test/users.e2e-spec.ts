import { Role } from '@prisma/client';
import * as request from 'supertest';
import {
  createE2eApp,
  E2eAppContext,
  resetDatabase,
  seedUserAndLogin,
} from './e2e-app.helper';

describe('Users (e2e)', () => {
  let ctx: E2eAppContext;

  beforeAll(async () => {
    ctx = await createE2eApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
  });

  afterAll(async () => {
    await ctx?.app?.close();
  });

  it('GET /api/v1/users lists users with role and without passwordHash', async () => {
    const admin = await seedUserAndLogin(ctx.app, ctx.prisma, {
      name: 'Admin User',
      email: 'admin@e2e.local',
      role: Role.ADMIN,
    });

    const res = await request(ctx.app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toEqual(
      expect.objectContaining({
        id: admin.user.id,
        email: 'admin@e2e.local',
        role: Role.ADMIN,
        isActive: true,
      }),
    );
    expect(res.body[0].passwordHash).toBeUndefined();
  });

  it('POST /api/v1/users creates OPERATOR by default, explicit ADMIN, and rejects duplicate email with 409', async () => {
    const admin = await seedUserAndLogin(ctx.app, ctx.prisma);

    const operatorRes = await request(ctx.app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        name: 'Operator One',
        email: 'op1@e2e.local',
        password: 'OperatorPass123!',
      })
      .expect(201);

    expect(operatorRes.body.role).toBe(Role.OPERATOR);
    expect(operatorRes.body.passwordHash).toBeUndefined();

    const admin2Res = await request(ctx.app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        name: 'Second Admin',
        email: 'admin2@e2e.local',
        password: 'AdminPass123!',
        role: Role.ADMIN,
      })
      .expect(201);

    expect(admin2Res.body.role).toBe(Role.ADMIN);

    const dupRes = await request(ctx.app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        name: 'Duplicate',
        email: 'op1@e2e.local',
        password: 'AnotherPass123!',
      })
      .expect(409);

    expect(dupRes.body.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('PATCH /api/v1/users/:id revokes active sessions on password change or deactivation', async () => {
    const admin = await seedUserAndLogin(ctx.app, ctx.prisma, {
      email: 'admin@e2e.local',
      role: Role.ADMIN,
    });
    const operator = await seedUserAndLogin(ctx.app, ctx.prisma, {
      name: 'Operator Target',
      email: 'target@e2e.local',
      role: Role.OPERATOR,
    });

    await request(ctx.app.getHttpServer())
      .patch(`/api/v1/users/${operator.user.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ password: 'NewPassword123!' })
      .expect(200);

    await request(ctx.app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${operator.accessToken}`)
      .expect(401);

    const relogin = await request(ctx.app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: operator.user.email, password: 'NewPassword123!' })
      .expect(200);

    await request(ctx.app.getHttpServer())
      .patch(`/api/v1/users/${operator.user.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ isActive: false })
      .expect(200);

    await request(ctx.app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${relogin.body.accessToken}`)
      .expect(401);
  });

  it('PATCH /api/v1/users/:id returns 409 LAST_ADMIN_PROTECTED when deactivating or demoting last active ADMIN', async () => {
    const admin = await seedUserAndLogin(ctx.app, ctx.prisma, {
      email: 'only-admin@e2e.local',
      role: Role.ADMIN,
    });

    const deactivateRes = await request(ctx.app.getHttpServer())
      .patch(`/api/v1/users/${admin.user.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ isActive: false })
      .expect(409);

    expect(deactivateRes.body.code).toBe('LAST_ADMIN_PROTECTED');

    const demoteRes = await request(ctx.app.getHttpServer())
      .patch(`/api/v1/users/${admin.user.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: Role.OPERATOR })
      .expect(409);

    expect(demoteRes.body.code).toBe('LAST_ADMIN_PROTECTED');
  });
});
