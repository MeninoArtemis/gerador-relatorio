import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, ReportStatus } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import {
  formatIsoDate,
  parseIsoDate,
  round2,
  toNum,
} from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateReportDto, ReportItemInputDto } from './dto/create-report.dto';
import { ReportQueryDto } from './dto/report-query.dto';
import { UpdateReportDto } from './dto/update-report.dto';

export interface ReportItemResponse {
  id: string;
  position: number;
  quantity: string;
  description: string;
  unitCost: number;
}

export interface ReportResponse {
  id: string;
  reportDate: string;
  customer: string;
  serviceOrder: string;
  componentId: string;
  photo1DataUrl: string | null;
  photo2DataUrl: string | null;
  totalAmount: number;
  status: ReportStatus;
  notes: string | null;
  items: ReportItemResponse[];
  createdAt: string;
  updatedAt: string;
}

type ReportWithItems = Prisma.RewindReportGetPayload<{
  include: { items: true };
}>;

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private computeTotal(items: ReportItemInputDto[]): number {
    return round2(items.reduce((sum, item) => sum + round2(toNum(item.unitCost)), 0));
  }

  private mapReport(report: ReportWithItems): ReportResponse {
    return {
      id: report.id,
      reportDate: formatIsoDate(report.reportDate) || '',
      customer: report.customer,
      serviceOrder: report.serviceOrder,
      componentId: report.componentId,
      photo1DataUrl: report.photo1DataUrl ?? null,
      photo2DataUrl: report.photo2DataUrl ?? null,
      totalAmount: round2(toNum(report.totalAmount)),
      status: report.status,
      notes: report.notes ?? null,
      items: [...report.items]
        .sort((a, b) => a.position - b.position)
        .map((item) => ({
          id: item.id,
          position: item.position,
          quantity: item.quantity,
          description: item.description,
          unitCost: round2(toNum(item.unitCost)),
        })),
      createdAt: report.createdAt.toISOString(),
      updatedAt: report.updatedAt.toISOString(),
    };
  }

  async findAll(query: ReportQueryDto): Promise<ReportResponse[]> {
    const where: Prisma.RewindReportWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.from || query.to) {
      where.reportDate = {};
      if (query.from) {
        where.reportDate.gte = parseIsoDate(query.from);
      }
      if (query.to) {
        where.reportDate.lte = parseIsoDate(query.to);
      }
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { customer: { contains: term, mode: 'insensitive' } },
        { serviceOrder: { contains: term, mode: 'insensitive' } },
        { componentId: { contains: term, mode: 'insensitive' } },
      ];
    }

    const rows = await this.prisma.rewindReport.findMany({
      where,
      include: { items: { orderBy: { position: 'asc' } } },
      orderBy: [{ reportDate: 'desc' }, { createdAt: 'desc' }],
      take: query.limit ?? 100,
      skip: query.offset ?? 0,
    });

    return rows.map((row) => this.mapReport(row));
  }

  async findOne(id: string): Promise<ReportResponse> {
    const report = await this.prisma.rewindReport.findUnique({
      where: { id },
      include: { items: { orderBy: { position: 'asc' } } },
    });

    if (!report) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'REPORT_NOT_FOUND',
        'Relatório não encontrado.',
      );
    }

    return this.mapReport(report);
  }

  async create(dto: CreateReportDto, userId?: string): Promise<ReportResponse> {
    const totalAmount = this.computeTotal(dto.items);
    const created = await this.prisma.rewindReport.create({
      data: {
        reportDate: parseIsoDate(dto.reportDate),
        customer: dto.customer.trim(),
        serviceOrder: dto.serviceOrder.trim(),
        componentId: dto.componentId.trim(),
        photo1DataUrl: dto.photo1DataUrl || null,
        photo2DataUrl: dto.photo2DataUrl || null,
        totalAmount,
        status: dto.status ?? ReportStatus.FINALIZED,
        notes: dto.notes?.trim() || null,
        createdById: userId ?? null,
        items: {
          create: dto.items.map((item, index) => ({
            position: index,
            quantity: item.quantity.trim(),
            description: item.description.trim(),
            unitCost: round2(toNum(item.unitCost)),
          })),
        },
      },
      include: { items: { orderBy: { position: 'asc' } } },
    });

    return this.mapReport(created);
  }

  async update(id: string, dto: UpdateReportDto): Promise<ReportResponse> {
    const existing = await this.prisma.rewindReport.findUnique({
      where: { id },
      include: { items: { orderBy: { position: 'asc' } } },
    });

    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'REPORT_NOT_FOUND',
        'Relatório não encontrado.',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.items !== undefined) {
        await tx.rewindReportItem.deleteMany({ where: { reportId: id } });
      }

      const nextTotal =
        dto.items !== undefined
          ? this.computeTotal(dto.items)
          : round2(toNum(existing.totalAmount));

      return tx.rewindReport.update({
        where: { id },
        data: {
          reportDate:
            dto.reportDate !== undefined ? parseIsoDate(dto.reportDate) : undefined,
          customer: dto.customer !== undefined ? dto.customer.trim() : undefined,
          serviceOrder:
            dto.serviceOrder !== undefined ? dto.serviceOrder.trim() : undefined,
          componentId:
            dto.componentId !== undefined ? dto.componentId.trim() : undefined,
          photo1DataUrl:
            dto.photo1DataUrl !== undefined ? dto.photo1DataUrl || null : undefined,
          photo2DataUrl:
            dto.photo2DataUrl !== undefined ? dto.photo2DataUrl || null : undefined,
          status: dto.status,
          notes: dto.notes !== undefined ? dto.notes?.trim() || null : undefined,
          totalAmount: nextTotal,
          items:
            dto.items !== undefined
              ? {
                  create: dto.items.map((item, index) => ({
                    position: index,
                    quantity: item.quantity.trim(),
                    description: item.description.trim(),
                    unitCost: round2(toNum(item.unitCost)),
                  })),
                }
              : undefined,
        },
        include: { items: { orderBy: { position: 'asc' } } },
      });
    });

    return this.mapReport(updated);
  }

  async duplicate(id: string, userId?: string): Promise<ReportResponse> {
    const existing = await this.prisma.rewindReport.findUnique({
      where: { id },
      include: { items: { orderBy: { position: 'asc' } } },
    });

    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'REPORT_NOT_FOUND',
        'Relatório não encontrado.',
      );
    }

    const suffix = '-COPIA';
    const serviceOrder = `${existing.serviceOrder.slice(0, 80 - suffix.length)}${suffix}`;

    const copy = await this.prisma.rewindReport.create({
      data: {
        reportDate: parseIsoDate(),
        customer: existing.customer,
        serviceOrder,
        componentId: existing.componentId,
        photo1DataUrl: existing.photo1DataUrl,
        photo2DataUrl: existing.photo2DataUrl,
        totalAmount: existing.totalAmount,
        status: ReportStatus.DRAFT,
        notes: existing.notes,
        createdById: userId ?? null,
        items: {
          create: existing.items.map((item, index) => ({
            position: index,
            quantity: item.quantity,
            description: item.description,
            unitCost: item.unitCost,
          })),
        },
      },
      include: { items: { orderBy: { position: 'asc' } } },
    });

    return this.mapReport(copy);
  }

  async remove(id: string): Promise<{ deleted: true; id: string }> {
    const existing = await this.prisma.rewindReport.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'REPORT_NOT_FOUND',
        'Relatório não encontrado.',
      );
    }

    await this.prisma.rewindReport.delete({ where: { id } });
    return { deleted: true, id };
  }
}
