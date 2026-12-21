'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { AlertCard } from '@/components/molecules/AlertCard';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import { formatBrl } from '@/features/reports/report-formatters';
import {
  useDeleteReport,
  useDuplicateReport,
  useReports,
} from '@/features/reports/use-reports';
import { translateApiError } from '@/lib/api-errors';
import type { ReportStatus, RewindReport } from '@/types/contracts';

export default function ReportsHistoryPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ReportStatus | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const reportsQuery = useReports({ search, status, from, to });
  const duplicateMutation = useDuplicateReport();
  const deleteMutation = useDeleteReport();

  const hasFilters = Boolean(search || status || from || to);

  const handleClearFilters = () => {
    setSearch('');
    setStatus('');
    setFrom('');
    setTo('');
  };

  const handleDuplicate = (id: string) => {
    setActionError(null);
    duplicateMutation.mutate(id, {
      onSuccess: (copy) => {
        router.push(`/reports/${copy.id}`);
      },
      onError: (err) => setActionError(translateApiError(err)),
    });
  };

  const handleDelete = (report: RewindReport) => {
    setActionError(null);
    if (!window.confirm(`Excluir o relatório OS ${report.serviceOrder} (${report.customer})?`)) {
      return;
    }
    deleteMutation.mutate(report.id, {
      onError: (err) => setActionError(translateApiError(err)),
    });
  };

  const columns: DataTableColumn<RewindReport>[] = [
    {
      key: 'reportDate',
      label: 'Data',
      sortAccessor: (r) => r.reportDate,
      render: (r) => r.reportDate.split('-').reverse().join('/'),
    },
    {
      key: 'serviceOrder',
      label: 'OS',
      sortAccessor: (r) => r.serviceOrder,
      render: (r) => <b>{r.serviceOrder}</b>,
    },
    {
      key: 'customer',
      label: 'Cliente',
      isCardTitle: true,
      sortAccessor: (r) => r.customer,
      render: (r) => r.customer,
    },
    {
      key: 'componentId',
      label: 'Componente',
      sortAccessor: (r) => r.componentId,
      render: (r) => r.componentId,
    },
    {
      key: 'status',
      label: 'Status',
      sortAccessor: (r) => r.status,
      render: (r) => (
        <Badge variant={r.status === 'FINALIZED' ? 'pos' : 'warn'}>
          {r.status === 'FINALIZED' ? 'Finalizado' : 'Rascunho'}
        </Badge>
      ),
    },
    {
      key: 'totalAmount',
      label: 'Total',
      alignRight: true,
      sortAccessor: (r) => r.totalAmount,
      render: (r) => formatBrl(r.totalAmount),
    },
    {
      key: 'actions',
      label: 'Ações',
      isAction: true,
      render: (r) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Link href={`/reports/${r.id}`} className="btn btn-secondary btn-sm">
            Abrir
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleDuplicate(r.id)}
            disabled={duplicateMutation.isPending}
          >
            Duplicar
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => handleDelete(r)}
            disabled={deleteMutation.isPending}
          >
            Excluir
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="report-head">
        <div>
          <h2>Histórico de relatórios</h2>
          <p>Consulte, edite, duplique ou exclua relatórios salvos.</p>
        </div>
        <Link href="/reports/new" className="btn btn-primary">
          Novo relatório
        </Link>
      </div>

      {actionError ? (
        <div style={{ marginBottom: 14 }}>
          <AlertCard variant="danger" title={actionError} />
        </div>
      ) : null}

      <section className="card" style={{ marginBottom: 14 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 10,
            alignItems: 'end',
          }}
        >
          <div className="fld" style={{ marginBottom: 0 }}>
            <label htmlFor="hist-search">Buscar</label>
            <Input
              id="hist-search"
              placeholder="Cliente, OS ou componente"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="fld" style={{ marginBottom: 0 }}>
            <label htmlFor="hist-status">Status</label>
            <Select
              id="hist-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ReportStatus | '')}
            >
              <option value="">Todos</option>
              <option value="FINALIZED">Finalizados</option>
              <option value="DRAFT">Rascunhos</option>
            </Select>
          </div>
          <div className="fld" style={{ marginBottom: 0 }}>
            <label htmlFor="hist-from">De</label>
            <Input
              id="hist-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="fld" style={{ marginBottom: 0 }}>
            <label htmlFor="hist-to">Até</label>
            <Input
              id="hist-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          {hasFilters ? (
            <div>
              <Button variant="secondary" onClick={handleClearFilters}>
                Limpar filtros
              </Button>
            </div>
          ) : null}
        </div>
      </section>

      {reportsQuery.isLoading ? (
        <div className="card">Carregando relatórios...</div>
      ) : reportsQuery.isError ? (
        <AlertCard
          variant="danger"
          title={translateApiError(reportsQuery.error)}
        />
      ) : (
        <DataTable
          rows={reportsQuery.data ?? []}
          columns={columns}
          rowKey={(row) => row.id}
          emptyMessage="Nenhum relatório encontrado."
          hasFilters={hasFilters}
          onClearFilters={handleClearFilters}
        />
      )}
    </div>
  );
}
