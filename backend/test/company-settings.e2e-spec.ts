import * as request from 'supertest';
import {
  createE2eApp,
  E2eAppContext,
  INVALID_SVG_DATA_URL,
  resetDatabase,
  seedUserAndLogin,
  VALID_PNG_DATA_URL,
} from './e2e-app.helper';

describe('Company Settings (e2e)', () => {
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

  it('GET /api/v1/company-settings returns defaults when empty', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);

    const res = await request(ctx.app.getHttpServer())
      .get('/api/v1/company-settings')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body).toEqual(
      expect.objectContaining({
        id: null,
        cnpj: '38.585.501/0001-87',
        city: 'Campina Grande',
        logoDataUrl: null,
        updatedAt: null,
      }),
    );
  });

  it('PUT /api/v1/company-settings saves valid data with PNG base64 logoDataUrl', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);

    const payload = {
      cnpj: '12.345.678/0001-99',
      address: 'Rua das Flores, 100',
      cep: '58400-000',
      phone: '(83) 99999-0000',
      technicalResponsible: 'Maria Silva',
      city: 'João Pessoa',
      logoDataUrl: VALID_PNG_DATA_URL,
    };

    const putRes = await request(ctx.app.getHttpServer())
      .put('/api/v1/company-settings')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(payload)
      .expect(200);

    expect(putRes.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        ...payload,
        updatedAt: expect.any(String),
      }),
    );

    const getRes = await request(ctx.app.getHttpServer())
      .get('/api/v1/company-settings')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(getRes.body.cnpj).toBe(payload.cnpj);
    expect(getRes.body.logoDataUrl).toBe(VALID_PNG_DATA_URL);
  });

  it('PUT /api/v1/company-settings rejects SVG data URL with 400', async () => {
    const { accessToken } = await seedUserAndLogin(ctx.app, ctx.prisma);

    await request(ctx.app.getHttpServer())
      .put('/api/v1/company-settings')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        cnpj: '12.345.678/0001-99',
        address: 'Rua das Flores, 100',
        cep: '58400-000',
        phone: '(83) 99999-0000',
        technicalResponsible: 'Maria Silva',
        city: 'João Pessoa',
        logoDataUrl: INVALID_SVG_DATA_URL,
      })
      .expect(400);
  });
});
