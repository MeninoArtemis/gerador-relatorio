import * as request from 'supertest';
import { createE2eApp, E2eAppContext } from './e2e-app.helper';

describe('Health (e2e)', () => {
  let ctx: E2eAppContext;

  beforeAll(async () => {
    ctx = await createE2eApp();
  });

  afterAll(async () => {
    await ctx?.app?.close();
  });

  it('GET /api/v1/health returns 200 with status ok without authentication', async () => {
    const res = await request(ctx.app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(res.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        timestamp: expect.any(String),
      }),
    );
  });
});
