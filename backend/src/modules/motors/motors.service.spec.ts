import { HttpStatus } from '@nestjs/common';
import { DomainException } from '../../common/exceptions/domain.exception';
import { PrismaService } from '../../prisma/prisma.service';
import { MotorsService } from './motors.service';

describe('MotorsService', () => {
  let service: MotorsService;
  let prisma: {
    motorWindingRecord: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      motorWindingRecord: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    service = new MotorsService(prisma as unknown as PrismaService);
  });

  it('trims serviceOrder and normalizes empty optional strings to null on create', async () => {
    const now = new Date('2026-12-22T12:00:00.000Z');
    prisma.motorWindingRecord.create.mockImplementation(async ({ data }) => ({
      id: '11111111-1111-1111-1111-111111111111',
      ...data,
      createdAt: now,
      updatedAt: now,
    }));

    const result = await service.create(
      {
        serviceOrder: '  966-26  ',
        brand: 'WEG',
        model: '   ',
        volts: '380-660',
        wire: '2x19-1x21',
      },
      'user-1',
    );

    expect(result.serviceOrder).toBe('966-26');
    expect(result.brand).toBe('WEG');
    expect(result.model).toBeNull();
    expect(result.volts).toBe('380-660');
    expect(result.wire).toBe('2x19-1x21');
    expect(result.createdAt).toBe(now.toISOString());
  });

  it('throws DomainException NOT_FOUND when motor record does not exist', async () => {
    prisma.motorWindingRecord.findUnique.mockResolvedValue(null);

    await expect(
      service.findOne('11111111-1111-1111-1111-111111111111'),
    ).rejects.toThrow(DomainException);

    try {
      await service.findOne('11111111-1111-1111-1111-111111111111');
    } catch (err) {
      expect((err as DomainException).getStatus()).toBe(HttpStatus.NOT_FOUND);
    }
  });

  it('filters by search term across key motor fields', async () => {
    prisma.motorWindingRecord.findMany.mockResolvedValue([]);

    await service.findAll({ search: 'WEG', cv: '25' });

    expect(prisma.motorWindingRecord.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          cv: { contains: '25', mode: 'insensitive' },
          OR: [
            { serviceOrder: { contains: 'WEG', mode: 'insensitive' } },
            { brand: { contains: 'WEG', mode: 'insensitive' } },
            { model: { contains: 'WEG', mode: 'insensitive' } },
            { cv: { contains: 'WEG', mode: 'insensitive' } },
            { rpm: { contains: 'WEG', mode: 'insensitive' } },
            { wire: { contains: 'WEG', mode: 'insensitive' } },
          ],
        }),
      }),
    );
  });

  it('duplicates an existing motor record with -COPIA suffix on serviceOrder', async () => {
    const now = new Date('2026-12-22T12:00:00.000Z');
    prisma.motorWindingRecord.findUnique.mockResolvedValue({
      id: '11111111-1111-1111-1111-111111111111',
      serviceOrder: '966-26',
      brand: 'WEG',
      model: 'W22',
      cv: '25',
      volts: '380-660',
      amperes: null,
      rpm: '1770',
      hz: null,
      insulation: null,
      ip: null,
      es: null,
      coreLength: '200',
      coreDiameter: '175',
      slots: '48',
      noLoadAmp: null,
      pitch: '10-12-14-16',
      turns: '25',
      wire: '2x19-1x21',
      seriesConnection: null,
      parallelConnection: 'TRIANGULO',
      terminals: '3',
      weightM: null,
      groupB: '6',
      coilsPerGroup: '4',
      notes: null,
      createdById: 'user-1',
      createdAt: now,
      updatedAt: now,
    });
    prisma.motorWindingRecord.create.mockImplementation(async ({ data }) => ({
      id: '22222222-2222-2222-2222-222222222222',
      ...data,
      createdAt: now,
      updatedAt: now,
    }));

    const copy = await service.duplicate(
      '11111111-1111-1111-1111-111111111111',
      'user-2',
    );

    expect(copy.serviceOrder).toBe('966-26-COPIA');
    expect(copy.brand).toBe('WEG');
    expect(copy.parallelConnection).toBe('TRIANGULO');
  });
});
