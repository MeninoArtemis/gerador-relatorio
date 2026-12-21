import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateCompanySettingsDto } from './dto/update-company-settings.dto';

export interface CompanySettingsResponse {
  id: string | null;
  cnpj: string;
  address: string;
  cep: string;
  phone: string;
  technicalResponsible: string;
  city: string;
  logoDataUrl: string | null;
  updatedAt: string | null;
}

const DEFAULT_COMPANY_SETTINGS: Omit<CompanySettingsResponse, 'id' | 'updatedAt'> = {
  cnpj: '38.585.501/0001-87',
  address: 'Av. José Amâncio Landriand - Liberdade - 629 - Liberdade',
  cep: '58660-000',
  phone: '(83) 3326-6362',
  technicalResponsible: 'Cristiena Barbosa Santos',
  city: 'Campina Grande',
  logoDataUrl: null,
};

@Injectable()
export class CompanySettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<CompanySettingsResponse> {
    const existing = await this.prisma.companySettings.findFirst({
      orderBy: { createdAt: 'asc' },
    });

    if (!existing) {
      return {
        id: null,
        ...DEFAULT_COMPANY_SETTINGS,
        updatedAt: null,
      };
    }

    return {
      id: existing.id,
      cnpj: existing.cnpj,
      address: existing.address,
      cep: existing.cep,
      phone: existing.phone,
      technicalResponsible: existing.technicalResponsible,
      city: existing.city,
      logoDataUrl: existing.logoDataUrl ?? null,
      updatedAt: existing.updatedAt.toISOString(),
    };
  }

  async upsert(
    dto: UpdateCompanySettingsDto,
    userId?: string,
  ): Promise<CompanySettingsResponse> {
    const existing = await this.prisma.companySettings.findFirst({
      orderBy: { createdAt: 'asc' },
    });

    const data = {
      cnpj: dto.cnpj.trim(),
      address: dto.address.trim(),
      cep: dto.cep.trim(),
      phone: dto.phone.trim(),
      technicalResponsible: dto.technicalResponsible.trim(),
      city: dto.city.trim(),
      logoDataUrl: dto.logoDataUrl === undefined ? undefined : dto.logoDataUrl || null,
      updatedById: userId ?? null,
    };

    const saved = existing
      ? await this.prisma.companySettings.update({
          where: { id: existing.id },
          data,
        })
      : await this.prisma.companySettings.create({
          data: {
            ...data,
            logoDataUrl: dto.logoDataUrl || null,
          },
        });

    return {
      id: saved.id,
      cnpj: saved.cnpj,
      address: saved.address,
      cep: saved.cep,
      phone: saved.phone,
      technicalResponsible: saved.technicalResponsible,
      city: saved.city,
      logoDataUrl: saved.logoDataUrl ?? null,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }
}
