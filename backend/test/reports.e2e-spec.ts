import { ReportStatus } from '@prisma/client';
import * as request from 'supertest';
import {
  createE2eApp,
  E2eAppContext,
  INVALID_SVG_DATA_URL,
  resetDatabase,
  seedUserAndLogin,
  VALID_PNG_DATA_URL,
} from './e2e-app.helper';

describe('Reports (e2e)', () => {
  let ctx: E2eAppContext;

  const baseReportPayload = {
    reportDate: '2026-12-21',
    customer: 'Anderson Souza',
    serviceOrder: 'OS-97276',
    componentId: 'Motor 20 cv 4 Polos',
    photo1DataUrl: VALID_PNG_DATA_URL,
    photo2DataUrl: null,
    status: ReportStatus.FINALIZED,
    notes: 'Rebobinamento completo',
    items: [
      { quantity: '01', description: 'Bobinamento', unitCost: 1200.5 },
      { quantity: '02', description: 'Rolamentos', unitCost: 199.75 },
    ],
  };

  beforeAll(async () => {
    ctx = await createE2eApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
  });

  afterAll(async () => {
    await ctx?.app?.close();
  });

  it('POST /api/v1/reports creates report and calculates totalAmount accurately', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);

    const res = await request(ctx.app.getHttpServer())
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(baseReportPayload)
      .expect(201);

    expect(res.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        reportDate: '2026-12-21',
        customer: 'Anderson Souza',
        serviceOrder: 'OS-97276',
        componentId: 'Motor 20 cv 4 Polos',
        totalAmount: 1400.25,
        status: ReportStatus.FINALIZED,
      }),
    );
    expect(res.body.items).toHaveLength(2);
  });

  it('GET /api/v1/reports supports status, from, to, search, limit and offset filters', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);
    const server = ctx.app.getHttpServer();

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        ...baseReportPayload,
        reportDate: '2026-11-10',
        customer: 'Cliente Alpha',
        serviceOrder: 'OS-1001',
        status: ReportStatus.DRAFT,
      })
      .expect(201);

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        ...baseReportPayload,
        reportDate: '2026-12-15',
        customer: 'Cliente Beta',
        serviceOrder: 'OS-2002',
        status: ReportStatus.FINALIZED,
      })
      .expect(201);

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        ...baseReportPayload,
        reportDate: '2026-12-20',
        customer: 'Cliente Gama',
        serviceOrder: 'OS-3003',
        status: ReportStatus.FINALIZED,
      })
      .expect(201);

    const draftRes = await request(server)
      .get('/api/v1/reports')
      .query({ status: ReportStatus.DRAFT })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(draftRes.body).toHaveLength(1);
    expect(draftRes.body[0].customer).toBe('Cliente Alpha');

    const dateRangeRes = await request(server)
      .get('/api/v1/reports')
      .query({ from: '2026-12-01', to: '2026-12-31' })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(dateRangeRes.body).toHaveLength(2);

    const searchRes = await request(server)
      .get('/api/v1/reports')
      .query({ search: 'OS-2002' })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(searchRes.body).toHaveLength(1);
    expect(searchRes.body[0].customer).toBe('Cliente Beta');

    const paginatedRes = await request(server)
      .get('/api/v1/reports')
      .query({ limit: 1, offset: 1 })
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(paginatedRes.body).toHaveLength(1);
    expect(paginatedRes.body[0].customer).toBe('Cliente Beta');
  });

  it('supports GET /:id, PATCH /:id and DELETE /:id', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);
    const server = ctx.app.getHttpServer();

    const created = await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(baseReportPayload)
      .expect(201);

    const id = created.body.id;

    const fetched = await request(server)
      .get(`/api/v1/reports/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(fetched.body.id).toBe(id);

    const updated = await request(server)
      .patch(`/api/v1/reports/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        customer: 'Anderson Atualizado',
        items: [{ quantity: '01', description: 'Serviço Único', unitCost: 500 }],
      })
      .expect(200);
    expect(updated.body.customer).toBe('Anderson Atualizado');
    expect(updated.body.totalAmount).toBe(500);

    const deleted = await request(server)
      .delete(`/api/v1/reports/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(deleted.body).toEqual({ deleted: true, id });

    await request(server)
      .get(`/api/v1/reports/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(404);
  });

  it('POST /api/v1/reports/:id/duplicate creates DRAFT and truncates serviceOrder to max 80 chars', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);
    const server = ctx.app.getHttpServer();

    const longServiceOrder = 'O'.repeat(80);
    const created = await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        ...baseReportPayload,
        serviceOrder: longServiceOrder,
        status: ReportStatus.FINALIZED,
      })
      .expect(201);

    const duplicated = await request(server)
      .post(`/api/v1/reports/${created.body.id}/duplicate`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(201);

    expect(duplicated.body.id).not.toBe(created.body.id);
    expect(duplicated.body.status).toBe(ReportStatus.DRAFT);
    expect(duplicated.body.serviceOrder.length).toBeLessThanOrEqual(80);
    expect(duplicated.body.serviceOrder).toBe(`${'O'.repeat(74)}-COPIA`);
  });

  it('rejects 400 for SVG photo, invalid reportDate, negative unitCost, and non-whitelisted fields', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);
    const server = ctx.app.getHttpServer();

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        ...baseReportPayload,
        photo1DataUrl: INVALID_SVG_DATA_URL,
      })
      .expect(400);

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        ...baseReportPayload,
        reportDate: '21/12/2026',
      })
      .expect(400);

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        ...baseReportPayload,
        items: [{ quantity: '01', description: 'Invalido', unitCost: -10 }],
      })
      .expect(400);

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        ...baseReportPayload,
        extraForbiddenField: 'not-allowed',
      })
      .expect(400);
  });
});
