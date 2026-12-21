import { HttpStatus } from '@nestjs/common';
import { ReportStatus } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import { PrismaService } from '../../prisma/prisma.service';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  let service: ReportsService;
  let prisma: {
    rewindReport: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    rewindReportItem: {
      deleteMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    prisma = {
      rewindReport: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      rewindReportItem: {
        deleteMany: jest.fn(),
      },
      $transaction: jest.fn((fn) => fn(prisma)),
    };

    service = new ReportsService(prisma as unknown as PrismaService);
  });

  it('calculates totalAmount deterministically from items on create', async () => {
    const now = new Date('2026-12-21T12:00:00.000Z');
    prisma.rewindReport.create.mockImplementation(async ({ data }) => ({
      id: '11111111-1111-1111-1111-111111111111',
      reportDate: data.reportDate,
      customer: data.customer,
      serviceOrder: data.serviceOrder,
      componentId: data.componentId,
      photo1DataUrl: data.photo1DataUrl,
      photo2DataUrl: data.photo2DataUrl,
      totalAmount: data.totalAmount,
      status: data.status,
      notes: data.notes,
      createdAt: now,
      updatedAt: now,
      items: data.items.create.map((it: any, idx: number) => ({
        id: `item-${idx}`,
        position: it.position,
        quantity: it.quantity,
        description: it.description,
        unitCost: it.unitCost,
      })),
    }));

    const result = await service.create(
      {
        reportDate: '2026-12-21',
        customer: 'Anderson Souza',
        serviceOrder: '97276',
        componentId: 'Motor 20 cv 4 Polos',
        items: [
          { quantity: '01', description: 'Bobinamento', unitCost: 3000 },
          { quantity: '02', description: 'Rolamento', unitCost: 200.5 },
          { quantity: '01', description: 'Tampa defletora', unitCost: 340.25 },
        ],
      },
      'user-1',
    );

    expect(result.totalAmount).toBe(3540.75);
    expect(result.status).toBe(ReportStatus.FINALIZED);
    expect(result.items).toHaveLength(3);
  });

  it('throws DomainException NOT_FOUND when report does not exist', async () => {
    prisma.rewindReport.findUnique.mockResolvedValue(null);

    await expect(
      service.findOne('11111111-1111-1111-1111-111111111111'),
    ).rejects.toThrow(DomainException);

    try {
      await service.findOne('11111111-1111-1111-1111-111111111111');
    } catch (err) {
      expect((err as DomainException).getStatus()).toBe(HttpStatus.NOT_FOUND);
    }
  });
});
