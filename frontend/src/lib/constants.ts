import type { IconName } from '@/components/atoms/Icon';

export const THEME_KEY = 'eletrobomba-theme';

export const SIDEBAR_COLLAPSED_KEY = 'eletrobomba-sidebar-collapsed';

export const SESSION_COOKIE_NAME = 'eletrobomba_session';

export const SESSION_MAX_AGE_SECONDS = 3600;

export type TabKey =
  | 'reports/new'
  | 'reports'
  | 'motors'
  | 'company'
  | 'backups'
  | 'audit-logs';

export type NavGroupKey = 'reports' | 'settings' | 'system';

export interface NavGroupDefinition {
  readonly key: NavGroupKey;
  readonly label: string;
}

export const NAV_GROUPS: readonly NavGroupDefinition[] = [
  { key: 'reports', label: 'Relatórios' },
  { key: 'settings', label: 'Cadastro' },
  { key: 'system', label: 'Sistema' },
] as const;

export interface TabDefinition {
  readonly key: TabKey;
  readonly label: string;
  readonly href: `/${TabKey}`;
  readonly group: NavGroupKey;
  readonly icon: IconName;
}

export const TABS: readonly TabDefinition[] = [
  {
    key: 'reports/new',
    label: 'Novo relatório',
    href: '/reports/new',
    group: 'reports',
    icon: 'entries',
  },
  {
    key: 'reports',
    label: 'Histórico de relatórios',
    href: '/reports',
    group: 'reports',
    icon: 'dashboard',
  },
  {
    key: 'motors',
    label: 'Histórico motores',
    href: '/motors',
    group: 'reports',
    icon: 'production',
  },
  {
    key: 'company',
    label: 'Dados da empresa',
    href: '/company',
    group: 'settings',
    icon: 'production',
  },
  {
    key: 'backups',
    label: 'Planilha e backup',
    href: '/backups',
    group: 'system',
    icon: 'backup',
  },
  {
    key: 'audit-logs',
    label: 'Auditoria',
    href: '/audit-logs',
    group: 'system',
    icon: 'history',
  },
] as const;
