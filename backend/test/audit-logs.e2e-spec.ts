import { ReportStatus } from '@prisma/client';
import * as request from 'supertest';
import {
  createE2eApp,
  E2eAppContext,
  resetDatabase,
  seedUserAndLogin,
  VALID_PNG_DATA_URL,
} from './e2e-app.helper';

describe('Audit Logs (e2e)', () => {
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

  it('sanitizes passwords and base64 image data URLs in audit log records', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);
    const server = ctx.app.getHttpServer();

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        reportDate: '2026-12-21',
        customer: 'Cliente Audit',
        serviceOrder: 'OS-AUD-1',
        componentId: 'Motor 15cv',
        photo1DataUrl: VALID_PNG_DATA_URL,
        status: ReportStatus.FINALIZED,
        items: [{ quantity: '01', description: 'Bobinamento', unitCost: 1500 }],
      })
      .expect(201);

    await request(server)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Operador Auditado',
        email: 'audit-op@e2e.local',
        password: 'SuperSecretPassword123!',
      })
      .expect(201);

    const logsRes = await request(server)
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const logs = logsRes.body as Array<{
      entity: string;
      action: string;
      changes: Record<string, unknown>;
    }>;

    const userLog = logs.find((entry) => entry.entity === 'users');
    expect(userLog).toBeDefined();
    expect(userLog?.changes.password).toBe('[REDACTED]');
    expect(JSON.stringify(userLog)).not.toContain('SuperSecretPassword123!');

    const reportLog = logs.find((entry) => entry.entity === 'reports');
    expect(reportLog).toBeDefined();
    expect(reportLog?.changes.photo1DataUrl).toEqual({
      omitted: true,
      mimeType: 'image/png',
      bytes: expect.any(Number),
    });
    expect(JSON.stringify(reportLog)).not.toContain('iVBORw0KGgo');
  });

  it('supports entity, from, to, limit filters and rejects invalid entity with 400', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);
    const server = ctx.app.getHttpServer();

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        reportDate: '2026-12-21',
        customer: 'Cliente Filtro',
        serviceOrder: 'OS-FLT-1',
        componentId: 'Motor 5cv',
        status: ReportStatus.FINALIZED,
        items: [{ quantity: '01', description: 'Teste', unitCost: 300 }],
      })
      .expect(201);

    await request(server)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Outro Operador',
        email: 'filter-op@e2e.local',
        password: 'FilterPassword123!',
      })
      .expect(201);

    const today = new Date().toISOString().slice(0, 10);

    const onlyReports = await request(server)
      .get('/api/v1/audit-logs')
      .query({ entity: 'reports', from: today, to: today, limit: 10 })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(onlyReports.body.length).toBeGreaterThanOrEqual(1);
    expect(
      onlyReports.body.every((entry: { entity: string }) => entry.entity === 'reports'),
    ).toBe(true);

    const limited = await request(server)
      .get('/api/v1/audit-logs')
      .query({ limit: 1 })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(limited.body).toHaveLength(1);

    await request(server)
      .get('/api/v1/audit-logs')
      .query({ entity: 'not-in-allowlist' })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400);
  });
});
