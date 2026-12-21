import 'reflect-metadata';
import { ReportStatus } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ImportBackupDto } from './import-backup.dto';

const VALID_PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgo=';
const SVG_DATA_URL = 'data:image/svg+xml;base64,PHN2Zz4=';

function buildValidPayload(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    schemaVersion: 1,
    exportedAt: '2026-12-21T12:00:00.000Z',
    companySettings: {
      cnpj: '38.585.501/0001-87',
      address: 'Av. José Amâncio Landriand - Liberdade - 629',
      cep: '58660-000',
      phone: '(83) 3326-6362',
      technicalResponsible: 'Cristiena Barbosa Santos',
      city: 'Campina Grande',
      logoDataUrl: VALID_PNG_DATA_URL,
    },
    reports: [
      {
        reportDate: '2026-12-21',
        customer: 'Anderson Souza',
        serviceOrder: '97276',
        componentId: 'Motor 20 cv 4 Polos',
        photo1DataUrl: VALID_PNG_DATA_URL,
        photo2DataUrl: null,
        status: ReportStatus.FINALIZED,
        notes: 'Motor entregue testado',
        items: [
          {
            position: 0,
            quantity: '01',
            description: 'Bobinamento',
            unitCost: 3000.5,
          },
        ],
      },
    ],
    ...overrides,
  };
}

async function validatePayload(payload: Record<string, unknown>) {
  const dto = plainToInstance(ImportBackupDto, payload);
  return validate(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
}

describe('ImportBackupDto', () => {
  it('accepts a valid backup payload with companySettings and PNG base64 images', async () => {
    const errors = await validatePayload(buildValidPayload());
    expect(errors).toHaveLength(0);
  });

  it('accepts a valid backup payload with companySettings null', async () => {
    const errors = await validatePayload(
      buildValidPayload({ companySettings: null }),
    );
    expect(errors).toHaveLength(0);
  });

  it('rejects schemaVersion different from 1', async () => {
    for (const schemaVersion of [0, 2, '1', null]) {
      const errors = await validatePayload(buildValidPayload({ schemaVersion }));
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'schemaVersion')).toBe(true);
    }
  });

  it('rejects reportDate outside YYYY-MM-DD format', async () => {
    for (const badDate of ['21/12/2026', '2026-12-21T00:00:00Z', '2026-1-1', '']) {
      const payload = buildValidPayload();
      payload.reports = [
        {
          ...(payload.reports as Record<string, unknown>[])[0],
          reportDate: badDate,
        },
      ];
      const errors = await validatePayload(payload);
      expect(errors.length).toBeGreaterThan(0);
    }
  });

  it('rejects negative unitCost or more than 2 decimal places', async () => {
    for (const badCost of [-1, -0.01, 10.123]) {
      const payload = buildValidPayload();
      const firstReport = (payload.reports as Record<string, unknown>[])[0];
      firstReport.items = [
        {
          position: 0,
          quantity: '01',
          description: 'Bobinamento',
          unitCost: badCost,
        },
      ];
      const errors = await validatePayload(payload);
      expect(errors.length).toBeGreaterThan(0);
    }
  });

  it('rejects photo1DataUrl with svg+xml data URL', async () => {
    const payload = buildValidPayload();
    const firstReport = (payload.reports as Record<string, unknown>[])[0];
    firstReport.photo1DataUrl = SVG_DATA_URL;

    const errors = await validatePayload(payload);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects logoDataUrl with svg+xml data URL', async () => {
    const payload = buildValidPayload();
    const companySettings = payload.companySettings as Record<string, unknown>;
    companySettings.logoDataUrl = SVG_DATA_URL;

    const errors = await validatePayload(payload);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects missing or non-array reports', async () => {
    const missingReports = buildValidPayload();
    delete (missingReports as Record<string, unknown>).reports;
    expect((await validatePayload(missingReports)).length).toBeGreaterThan(0);

    for (const badReports of [null, 'not-an-array', {}, 123]) {
      const errors = await validatePayload(
        buildValidPayload({ reports: badReports }),
      );
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'reports')).toBe(true);
    }
  });

  it('rejects unknown/non-whitelisted properties', async () => {
    const errors = await validatePayload(
      buildValidPayload({ extraField: 'unexpected' }),
    );
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects invalid report status and out-of-range item position', async () => {
    const badStatusPayload = buildValidPayload();
    (badStatusPayload.reports as Record<string, unknown>[])[0].status = 'INVALID';
    expect((await validatePayload(badStatusPayload)).length).toBeGreaterThan(0);

    const badPositionPayload = buildValidPayload();
    (
      (badPositionPayload.reports as Record<string, unknown>[])[0]
        .items as Record<string, unknown>[]
    )[0].position = -1;
    expect((await validatePayload(badPositionPayload)).length).toBeGreaterThan(0);
  });
});
