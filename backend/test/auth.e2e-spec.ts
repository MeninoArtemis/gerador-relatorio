import { Role } from '@prisma/client';
import * as request from 'supertest';
import {
  createE2eApp,
  E2eAppContext,
  resetDatabase,
  seedUserAndLogin,
} from './e2e-app.helper';

describe('Auth (e2e)', () => {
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

  it('POST /api/v1/auth/login with valid credentials returns 200, accessToken, expiresAt and user.role', async () => {
    const seeded = await seedUserAndLogin(ctx.app, ctx.prisma, {
      email: 'auth-admin@e2e.local',
      role: Role.ADMIN,
    });

    const res = await request(ctx.app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: seeded.user.email,
        password: seeded.password,
      })
      .expect(200);

    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.expiresAt).toEqual(expect.any(String));
    expect(res.body.user).toEqual(
      expect.objectContaining({
        id: seeded.user.id,
        email: seeded.user.email,
        role: Role.ADMIN,
      }),
    );
  });

  it('POST /api/v1/auth/login returns 401 INVALID_CREDENTIALS for wrong password and unknown email', async () => {
    const seeded = await seedUserAndLogin(ctx.app, ctx.prisma, {
      email: 'user@e2e.local',
    });

    const wrongPasswordRes = await request(ctx.app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: seeded.user.email,
        password: 'WrongPassword999!',
      })
      .expect(401);

    expect(wrongPasswordRes.body.code).toBe('INVALID_CREDENTIALS');

    const unknownEmailRes = await request(ctx.app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'missing@e2e.local',
        password: 'StrongPass123!',
      })
      .expect(401);

    expect(unknownEmailRes.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('GET /api/v1/auth/me returns 401 MISSING_TOKEN without token and 200 with user.role when authenticated', async () => {
    const unauthRes = await request(ctx.app.getHttpServer())
      .get('/api/v1/auth/me')
      .expect(401);

    expect(unauthRes.body.code).toBe('MISSING_TOKEN');

    const seeded = await seedUserAndLogin(ctx.app, ctx.prisma, {
      email: 'operator@e2e.local',
      role: Role.OPERATOR,
    });

    const authRes = await request(ctx.app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${seeded.accessToken}`)
      .expect(200);

    expect(authRes.body.user).toEqual(
      expect.objectContaining({
        id: seeded.user.id,
        email: seeded.user.email,
        role: Role.OPERATOR,
      }),
    );
    expect(authRes.body.expiresAt).toEqual(expect.any(String));
  });

  it('POST /api/v1/auth/logout revokes the session immediately', async () => {
    const seeded = await seedUserAndLogin(ctx.app, ctx.prisma);

    await request(ctx.app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${seeded.accessToken}`)
      .expect(200);

    const meAfterLogout = await request(ctx.app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${seeded.accessToken}`)
      .expect(401);

    expect(meAfterLogout.body.code).toBe('SESSION_EXPIRED');
  });
});
