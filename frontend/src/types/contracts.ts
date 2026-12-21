export type ReportStatus = 'DRAFT' | 'FINALIZED';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresAt: string;
  user: AuthUser;
}

export interface AuthMeResponse {
  user: AuthUser;
}

export interface ApiErrorBody {
  statusCode?: number;
  code?: string;
  message?: string | string[];
  path?: string;
  timestamp?: string;
}

export interface CompanySettings {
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

export interface UpdateCompanySettingsInput {
  cnpj: string;
  address: string;
  cep: string;
  phone: string;
  technicalResponsible: string;
  city: string;
  logoDataUrl?: string | null;
}

export interface ReportItem {
  id?: string;
  position?: number;
  quantity: string;
  description: string;
  unitCost: number;
}

export interface RewindReport {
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
  items: ReportItem[];
  createdAt: string;
  updatedAt: string;
}

export interface SaveReportInput {
  reportDate: string;
  customer: string;
  serviceOrder: string;
  componentId: string;
  photo1DataUrl?: string | null;
  photo2DataUrl?: string | null;
  status?: ReportStatus;
  notes?: string | null;
  items: Array<{
    quantity: string;
    description: string;
    unitCost: number;
  }>;
}

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  changes: unknown;
  createdAt: string;
  actor?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  companySettings: Omit<CompanySettings, 'id' | 'updatedAt'> | null;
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
