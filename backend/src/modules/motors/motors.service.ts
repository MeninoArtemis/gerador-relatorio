import { HttpStatus, Injectable } from '@nestjs/common';
import { MotorWindingRecord, Prisma } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMotorDto } from './dto/create-motor.dto';
import { MotorQueryDto } from './dto/motor-query.dto';
import { UpdateMotorDto } from './dto/update-motor.dto';

export interface MotorResponse {
  id: string;
  serviceOrder: string;
  brand: string | null;
  model: string | null;
  cv: string | null;
  volts: string | null;
  amperes: string | null;
  rpm: string | null;
  hz: string | null;
  insulation: string | null;
  ip: string | null;
  es: string | null;
  coreLength: string | null;
  coreDiameter: string | null;
  slots: string | null;
  noLoadAmp: string | null;
  pitch: string | null;
  turns: string | null;
  wire: string | null;
  seriesConnection: string | null;
  parallelConnection: string | null;
  terminals: string | null;
  weightM: string | null;
  groupB: string | null;
  coilsPerGroup: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

function normalizeOptional(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

@Injectable()
export class MotorsService {
  constructor(private readonly prisma: PrismaService) {}

  private mapMotor(record: MotorWindingRecord): MotorResponse {
    return {
      id: record.id,
      serviceOrder: record.serviceOrder,
      brand: record.brand ?? null,
      model: record.model ?? null,
      cv: record.cv ?? null,
      volts: record.volts ?? null,
      amperes: record.amperes ?? null,
      rpm: record.rpm ?? null,
      hz: record.hz ?? null,
      insulation: record.insulation ?? null,
      ip: record.ip ?? null,
      es: record.es ?? null,
      coreLength: record.coreLength ?? null,
      coreDiameter: record.coreDiameter ?? null,
      slots: record.slots ?? null,
      noLoadAmp: record.noLoadAmp ?? null,
      pitch: record.pitch ?? null,
      turns: record.turns ?? null,
      wire: record.wire ?? null,
      seriesConnection: record.seriesConnection ?? null,
      parallelConnection: record.parallelConnection ?? null,
      terminals: record.terminals ?? null,
      weightM: record.weightM ?? null,
      groupB: record.groupB ?? null,
      coilsPerGroup: record.coilsPerGroup ?? null,
      notes: record.notes ?? null,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  }

  async findAll(query: MotorQueryDto): Promise<MotorResponse[]> {
    const where: Prisma.MotorWindingRecordWhereInput = {};

    if (query.brand?.trim()) {
      where.brand = { contains: query.brand.trim(), mode: 'insensitive' };
    }
    if (query.cv?.trim()) {
      where.cv = { contains: query.cv.trim(), mode: 'insensitive' };
    }
    if (query.volts?.trim()) {
      where.volts = { contains: query.volts.trim(), mode: 'insensitive' };
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { serviceOrder: { contains: term, mode: 'insensitive' } },
        { brand: { contains: term, mode: 'insensitive' } },
        { model: { contains: term, mode: 'insensitive' } },
        { cv: { contains: term, mode: 'insensitive' } },
        { rpm: { contains: term, mode: 'insensitive' } },
        { wire: { contains: term, mode: 'insensitive' } },
      ];
    }

    const rows = await this.prisma.motorWindingRecord.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      take: query.limit ?? 100,
      skip: query.offset ?? 0,
    });

    return rows.map((row) => this.mapMotor(row));
  }

  async findOne(id: string): Promise<MotorResponse> {
    const record = await this.prisma.motorWindingRecord.findUnique({
      where: { id },
    });

    if (!record) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'MOTOR_NOT_FOUND',
        'Ficha de motor não encontrada.',
      );
    }

    return this.mapMotor(record);
  }

  async create(dto: CreateMotorDto, userId?: string): Promise<MotorResponse> {
    const created = await this.prisma.motorWindingRecord.create({
      data: {
        serviceOrder: dto.serviceOrder.trim(),
        brand: normalizeOptional(dto.brand),
        model: normalizeOptional(dto.model),
        cv: normalizeOptional(dto.cv),
        volts: normalizeOptional(dto.volts),
        amperes: normalizeOptional(dto.amperes),
        rpm: normalizeOptional(dto.rpm),
        hz: normalizeOptional(dto.hz),
        insulation: normalizeOptional(dto.insulation),
        ip: normalizeOptional(dto.ip),
        es: normalizeOptional(dto.es),
        coreLength: normalizeOptional(dto.coreLength),
        coreDiameter: normalizeOptional(dto.coreDiameter),
        slots: normalizeOptional(dto.slots),
        noLoadAmp: normalizeOptional(dto.noLoadAmp),
        pitch: normalizeOptional(dto.pitch),
        turns: normalizeOptional(dto.turns),
        wire: normalizeOptional(dto.wire),
        seriesConnection: normalizeOptional(dto.seriesConnection),
        parallelConnection: normalizeOptional(dto.parallelConnection),
        terminals: normalizeOptional(dto.terminals),
        weightM: normalizeOptional(dto.weightM),
        groupB: normalizeOptional(dto.groupB),
        coilsPerGroup: normalizeOptional(dto.coilsPerGroup),
        notes: normalizeOptional(dto.notes),
        createdById: userId ?? null,
      },
    });

    return this.mapMotor(created);
  }

  async update(id: string, dto: UpdateMotorDto): Promise<MotorResponse> {
    const existing = await this.prisma.motorWindingRecord.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'MOTOR_NOT_FOUND',
        'Ficha de motor não encontrada.',
      );
    }

    const updated = await this.prisma.motorWindingRecord.update({
      where: { id },
      data: {
        serviceOrder:
          dto.serviceOrder !== undefined ? dto.serviceOrder.trim() : undefined,
        brand: dto.brand !== undefined ? normalizeOptional(dto.brand) : undefined,
        model: dto.model !== undefined ? normalizeOptional(dto.model) : undefined,
        cv: dto.cv !== undefined ? normalizeOptional(dto.cv) : undefined,
        volts: dto.volts !== undefined ? normalizeOptional(dto.volts) : undefined,
        amperes:
          dto.amperes !== undefined ? normalizeOptional(dto.amperes) : undefined,
        rpm: dto.rpm !== undefined ? normalizeOptional(dto.rpm) : undefined,
        hz: dto.hz !== undefined ? normalizeOptional(dto.hz) : undefined,
        insulation:
          dto.insulation !== undefined
            ? normalizeOptional(dto.insulation)
            : undefined,
        ip: dto.ip !== undefined ? normalizeOptional(dto.ip) : undefined,
        es: dto.es !== undefined ? normalizeOptional(dto.es) : undefined,
        coreLength:
          dto.coreLength !== undefined
            ? normalizeOptional(dto.coreLength)
            : undefined,
        coreDiameter:
          dto.coreDiameter !== undefined
            ? normalizeOptional(dto.coreDiameter)
            : undefined,
        slots: dto.slots !== undefined ? normalizeOptional(dto.slots) : undefined,
        noLoadAmp:
          dto.noLoadAmp !== undefined
            ? normalizeOptional(dto.noLoadAmp)
            : undefined,
        pitch: dto.pitch !== undefined ? normalizeOptional(dto.pitch) : undefined,
        turns: dto.turns !== undefined ? normalizeOptional(dto.turns) : undefined,
        wire: dto.wire !== undefined ? normalizeOptional(dto.wire) : undefined,
        seriesConnection:
          dto.seriesConnection !== undefined
            ? normalizeOptional(dto.seriesConnection)
            : undefined,
        parallelConnection:
          dto.parallelConnection !== undefined
            ? normalizeOptional(dto.parallelConnection)
            : undefined,
        terminals:
          dto.terminals !== undefined
            ? normalizeOptional(dto.terminals)
            : undefined,
        weightM:
          dto.weightM !== undefined ? normalizeOptional(dto.weightM) : undefined,
        groupB:
          dto.groupB !== undefined ? normalizeOptional(dto.groupB) : undefined,
        coilsPerGroup:
          dto.coilsPerGroup !== undefined
            ? normalizeOptional(dto.coilsPerGroup)
            : undefined,
        notes: dto.notes !== undefined ? normalizeOptional(dto.notes) : undefined,
      },
    });

    return this.mapMotor(updated);
  }

  async duplicate(id: string, userId?: string): Promise<MotorResponse> {
    const existing = await this.prisma.motorWindingRecord.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'MOTOR_NOT_FOUND',
        'Ficha de motor não encontrada.',
      );
    }

    const suffix = '-COPIA';
    const serviceOrder = `${existing.serviceOrder.slice(0, 80 - suffix.length)}${suffix}`;

    const copy = await this.prisma.motorWindingRecord.create({
      data: {
        serviceOrder,
        brand: existing.brand,
        model: existing.model,
        cv: existing.cv,
        volts: existing.volts,
        amperes: existing.amperes,
        rpm: existing.rpm,
        hz: existing.hz,
        insulation: existing.insulation,
        ip: existing.ip,
        es: existing.es,
        coreLength: existing.coreLength,
        coreDiameter: existing.coreDiameter,
        slots: existing.slots,
        noLoadAmp: existing.noLoadAmp,
        pitch: existing.pitch,
        turns: existing.turns,
        wire: existing.wire,
        seriesConnection: existing.seriesConnection,
        parallelConnection: existing.parallelConnection,
        terminals: existing.terminals,
        weightM: existing.weightM,
        groupB: existing.groupB,
        coilsPerGroup: existing.coilsPerGroup,
        notes: existing.notes,
        createdById: userId ?? null,
      },
    });

    return this.mapMotor(copy);
  }

  async remove(id: string): Promise<{ deleted: true; id: string }> {
    const existing = await this.prisma.motorWindingRecord.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'MOTOR_NOT_FOUND',
        'Ficha de motor não encontrada.',
      );
    }

    await this.prisma.motorWindingRecord.delete({ where: { id } });
    return { deleted: true, id };
  }
}
