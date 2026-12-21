'use client';

import { AlertCard } from '@/components/molecules/AlertCard';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import { useAuditLogs } from '@/features/audit/use-audit-logs';
import { translateApiError } from '@/lib/api-errors';
import type { AuditLogEntry } from '@/types/contracts';

const columns: DataTableColumn<AuditLogEntry>[] = [
  {
    key: 'createdAt',
    label: 'Data/Hora',
    sortAccessor: (r) => r.createdAt,
    render: (r) => new Date(r.createdAt).toLocaleString('pt-BR'),
  },
  {
    key: 'actor',
    label: 'Usuário',
    isCardTitle: true,
    sortAccessor: (r) => r.actor?.name ?? '',
    render: (r) => r.actor?.name ?? 'Sistema',
  },
  {
    key: 'action',
    label: 'Ação',
    sortAccessor: (r) => r.action,
    render: (r) => <code>{r.action}</code>,
  },
  {
    key: 'entity',
    label: 'Recurso',
    sortAccessor: (r) => r.entity,
    render: (r) => r.entity,
  },
];

export default function AuditLogsPage() {
  const logsQuery = useAuditLogs(50);

  return (
    <div>
      <div className="report-head">
        <div>
          <h2>Auditoria</h2>
          <p>Registro das últimas ações realizadas no sistema.</p>
        </div>
      </div>

      {logsQuery.isLoading ? (
        <div className="card">Carregando histórico de auditoria...</div>
      ) : logsQuery.isError ? (
        <AlertCard
          variant="danger"
          title={translateApiError(logsQuery.error)}
        />
      ) : (
        <DataTable
          rows={logsQuery.data ?? []}
          columns={columns}
          rowKey={(row) => row.id}
          emptyMessage="Nenhum registro de auditoria encontrado."
        />
      )}
    </div>
  );
}
