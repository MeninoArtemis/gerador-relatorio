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

describe('Backups (e2e)', () => {
  let ctx: E2eAppContext;

  const sampleCompanySettings = {
    cnpj: '11.222.333/0001-44',
    address: 'Av. Industrial, 500',
    cep: '58400-100',
    phone: '(83) 3333-4444',
    technicalResponsible: 'Carlos Técnico',
    city: 'Campina Grande',
    logoDataUrl: VALID_PNG_DATA_URL,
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

  it('GET /api/v1/backups/export returns schemaVersion 1, companySettings and reports', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);
    const server = ctx.app.getHttpServer();

    await request(server)
      .put('/api/v1/company-settings')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(sampleCompanySettings)
      .expect(200);

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        reportDate: '2026-12-21',
        customer: 'Cliente Export',
        serviceOrder: 'OS-EXP-1',
        componentId: 'Bomba 5cv',
        status: ReportStatus.FINALIZED,
        items: [{ quantity: '01', description: 'Bobina', unitCost: 850 }],
      })
      .expect(201);

    const exportRes = await request(server)
      .get('/api/v1/backups/export')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(exportRes.body.schemaVersion).toBe(1);
    expect(exportRes.body.companySettings).toEqual(
      expect.objectContaining({
        cnpj: sampleCompanySettings.cnpj,
        city: sampleCompanySettings.city,
      }),
    );
    expect(exportRes.body.reports).toHaveLength(1);
    expect(exportRes.body.reports[0].customer).toBe('Cliente Export');
  });

  it('POST /api/v1/backups/import rejects invalid payloads with 400 and preserves existing reports', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);
    const server = ctx.app.getHttpServer();

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        reportDate: '2026-12-21',
        customer: 'Relatório Preservado',
        serviceOrder: 'OS-KEEP-1',
        componentId: 'Motor 10cv',
        status: ReportStatus.FINALIZED,
        items: [{ quantity: '01', description: 'Serviço', unitCost: 500 }],
      })
      .expect(201);

    await request(server)
      .post('/api/v1/backups/import')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        schemaVersion: 2,
        reports: [],
      })
      .expect(400);

    await request(server)
      .post('/api/v1/backups/import')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        schemaVersion: 1,
        reports: [
          {
            reportDate: '2026-12-21',
            customer: 'Malicioso',
            serviceOrder: 'OS-SVG',
            componentId: 'Motor',
            photo1DataUrl: INVALID_SVG_DATA_URL,
            status: ReportStatus.FINALIZED,
            items: [],
          },
        ],
      })
      .expect(400);

    await request(server)
      .post('/api/v1/backups/import')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        schemaVersion: 1,
        reports: [
          {
            reportDate: '2026-12-21',
            customer: 'Custo Negativo',
            serviceOrder: 'OS-NEG',
            componentId: 'Motor',
            status: ReportStatus.FINALIZED,
            items: [
              {
                position: 0,
                quantity: '01',
                description: 'Item',
                unitCost: -1,
              },
            ],
          },
        ],
      })
      .expect(400);

    const reportsAfter = await request(server)
      .get('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(reportsAfter.body).toHaveLength(1);
    expect(reportsAfter.body[0].customer).toBe('Relatório Preservado');
  });

  it('POST /api/v1/backups/import with valid payload replaces existing data', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);
    const server = ctx.app.getHttpServer();

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        reportDate: '2026-12-01',
        customer: 'Antigo',
        serviceOrder: 'OS-OLD',
        componentId: 'Motor Antigo',
        status: ReportStatus.DRAFT,
        items: [{ quantity: '01', description: 'Antigo', unitCost: 100 }],
      })
      .expect(201);

    const importRes = await request(server)
      .post('/api/v1/backups/import')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        companySettings: sampleCompanySettings,
        reports: [
          {
            reportDate: '2026-12-20',
            customer: 'Novo Importado',
            serviceOrder: 'OS-NEW-1',
            componentId: 'Motor Novo',
            photo1DataUrl: VALID_PNG_DATA_URL,
            photo2DataUrl: null,
            status: ReportStatus.FINALIZED,
            notes: 'Importado via backup',
            items: [
              {
                position: 0,
                quantity: '01',
                description: 'Rebobinamento',
                unitCost: 950.5,
              },
            ],
          },
        ],
      })
      .expect(201);

    expect(importRes.body).toEqual({
      importedReports: 1,
      updatedCompanySettings: true,
    });

    const reportsRes = await request(server)
      .get('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(reportsRes.body).toHaveLength(1);
    expect(reportsRes.body[0].customer).toBe('Novo Importado');
    expect(reportsRes.body[0].totalAmount).toBe(950.5);

    const settingsRes = await request(server)
      .get('/api/v1/company-settings')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(settingsRes.body.cnpj).toBe(sampleCompanySettings.cnpj);
  });

  it('POST /api/v1/backups/reset rejects invalid confirmation (400) and deletes reports with APAGAR DADOS', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);
    const server = ctx.app.getHttpServer();

    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        reportDate: '2026-12-21',
        customer: 'Para Resetar',
        serviceOrder: 'OS-RST-1',
        componentId: 'Motor',
        status: ReportStatus.FINALIZED,
        items: [{ quantity: '01', description: 'Item', unitCost: 200 }],
      })
      .expect(201);

    const badReset = await request(server)
      .post('/api/v1/backups/reset')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ confirmation: 'ERRADO' })
      .expect(400);
    expect(badReset.body.code).toBe('INVALID_CONFIRMATION');

    const okReset = await request(server)
      .post('/api/v1/backups/reset')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ confirmation: 'APAGAR DADOS' })
      .expect(201);
    expect(okReset.body).toEqual({ deletedReports: 1 });

    const remaining = await request(server)
      .get('/api/v1/reports')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(remaining.body).toEqual([]);
  });
});
