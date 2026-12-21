import { HttpStatus, Injectable } from '@nestjs/common';
import { ReportStatus } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import { formatIsoDate, parseIsoDate, round2, toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import { ImportBackupDto } from './dto/import-backup.dto';

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  companySettings: {
    cnpj: string;
    address: string;
    cep: string;
    phone: string;
    technicalResponsible: string;
    city: string;
    logoDataUrl: string | null;
  } | null;
  reports: Array<{
    reportDate: string;
    customer: string;
    serviceOrder: string;
    componentId: string;
    photo1DataUrl: string | null;
    photo2DataUrl: string | null;
    status: ReportStatus;
    notes: string | null;
    items: Array<{
      position: number;
      quantity: string;
      description: string;
      unitCost: number;
    }>;
  }>;
}

@Injectable()
export class BackupsService {
  constructor(private readonly prisma: PrismaService) {}

  async exportAll(): Promise<BackupPayload> {
    const [company, reports] = await Promise.all([
      this.prisma.companySettings.findFirst({ orderBy: { createdAt: 'asc' } }),
      this.prisma.rewindReport.findMany({
        include: { items: { orderBy: { position: 'asc' } } },
        orderBy: [{ reportDate: 'desc' }, { createdAt: 'desc' }],
      }),
    ]);

    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      companySettings: company
        ? {
            cnpj: company.cnpj,
            address: company.address,
            cep: company.cep,
            phone: company.phone,
            technicalResponsible: company.technicalResponsible,
            city: company.city,
            logoDataUrl: company.logoDataUrl ?? null,
          }
        : null,
      reports: reports.map((r) => ({
        reportDate: formatIsoDate(r.reportDate) || '',
        customer: r.customer,
        serviceOrder: r.serviceOrder,
        componentId: r.componentId,
        photo1DataUrl: r.photo1DataUrl ?? null,
        photo2DataUrl: r.photo2DataUrl ?? null,
        status: r.status,
        notes: r.notes ?? null,
        items: r.items.map((it) => ({
          position: it.position,
          quantity: it.quantity,
          description: it.description,
          unitCost: round2(toNum(it.unitCost)),
        })),
      })),
    };
  }

  async importAll(
    payload: ImportBackupDto,
    userId?: string,
  ): Promise<{ importedReports: number; updatedCompanySettings: boolean }> {
    if (!payload || !Array.isArray(payload.reports)) {
      throw new DomainException(
        HttpStatus.BAD_REQUEST,
        'INVALID_BACKUP_PAYLOAD',
        'Arquivo de backup inválido.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.rewindReportItem.deleteMany();
      await tx.rewindReport.deleteMany();

      if (payload.companySettings) {
        await tx.companySettings.deleteMany();
        await tx.companySettings.create({
          data: {
            cnpj: payload.companySettings.cnpj,
            address: payload.companySettings.address,
            cep: payload.companySettings.cep,
            phone: payload.companySettings.phone,
            technicalResponsible: payload.companySettings.technicalResponsible,
            city: payload.companySettings.city,
            logoDataUrl: payload.companySettings.logoDataUrl || null,
            updatedById: userId ?? null,
          },
        });
      }

      for (const r of payload.reports) {
        const items = Array.isArray(r.items) ? r.items : [];
        const totalAmount = round2(
          items.reduce((acc, item) => acc + round2(toNum(item.unitCost)), 0),
        );

        await tx.rewindReport.create({
          data: {
            reportDate: parseIsoDate(r.reportDate),
            customer: r.customer || '',
            serviceOrder: r.serviceOrder || '',
            componentId: r.componentId || '',
            photo1DataUrl: r.photo1DataUrl || null,
            photo2DataUrl: r.photo2DataUrl || null,
            totalAmount,
            status:
              r.status === ReportStatus.DRAFT
                ? ReportStatus.DRAFT
                : ReportStatus.FINALIZED,
            notes: r.notes || null,
            createdById: userId ?? null,
            items: {
              create: items.map((item, idx) => ({
                position: typeof item.position === 'number' ? item.position : idx,
                quantity: String(item.quantity ?? '01'),
                description: String(item.description ?? ''),
                unitCost: round2(toNum(item.unitCost)),
              })),
            },
          },
        });
      }
    });

    return {
      importedReports: payload.reports.length,
      updatedCompanySettings: Boolean(payload.companySettings),
    };
  }

  async resetAll(confirmation: string): Promise<{ deletedReports: number }> {
    if (confirmation !== 'APAGAR DADOS') {
      throw new DomainException(
        HttpStatus.BAD_REQUEST,
        'INVALID_CONFIRMATION',
        'Confirmação inválida. Digite exatamente APAGAR DADOS.',
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      await tx.rewindReportItem.deleteMany();
      const deleted = await tx.rewindReport.deleteMany();
      return deleted.count;
    });

    return { deletedReports: result };
  }
}
