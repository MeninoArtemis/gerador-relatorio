'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { AlertCard } from '@/components/molecules/AlertCard';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import {
  useDeleteMotor,
  useDuplicateMotor,
  useMotors,
} from '@/features/motors/use-motors';
import { translateApiError } from '@/lib/api-errors';
import type { MotorWindingRecord } from '@/types/contracts';

export default function MotorsHistoryPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('');
  const [cv, setCv] = useState('');
  const [volts, setVolts] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const motorsQuery = useMotors({ search, brand, cv, volts });
  const duplicateMutation = useDuplicateMotor();
  const deleteMutation = useDeleteMotor();

  const hasFilters = Boolean(search || brand || cv || volts);

  const handleClearFilters = () => {
    setSearch('');
    setBrand('');
    setCv('');
    setVolts('');
  };

  const handleDuplicate = (id: string) => {
    setActionError(null);
    duplicateMutation.mutate(id, {
      onSuccess: (copy) => {
        router.push(`/motors/${copy.id}`);
      },
      onError: (err) => setActionError(translateApiError(err)),
    });
  };

  const handleDelete = (motor: MotorWindingRecord) => {
    setActionError(null);
    if (
      !window.confirm(
        `Excluir a ficha do motor O.S ${motor.serviceOrder}${motor.brand ? ` (${motor.brand})` : ''}?`,
      )
    ) {
      return;
    }
    deleteMutation.mutate(motor.id, {
      onError: (err) => setActionError(translateApiError(err)),
    });
  };

  const columns: DataTableColumn<MotorWindingRecord>[] = [
    {
      key: 'serviceOrder',
      label: 'O.S',
      isCardTitle: true,
      sortAccessor: (m) => m.serviceOrder,
      render: (m) => <b>{m.serviceOrder}</b>,
    },
    {
      key: 'brand',
      label: 'Marca',
      sortAccessor: (m) => m.brand ?? '',
      render: (m) => m.brand ?? '—',
    },
    {
      key: 'model',
      label: 'Modelo',
      sortAccessor: (m) => m.model ?? '',
      render: (m) => m.model ?? '—',
    },
    {
      key: 'cv',
      label: 'Cv',
      sortAccessor: (m) => m.cv ?? '',
      render: (m) => m.cv ?? '—',
    },
    {
      key: 'volts',
      label: 'Volts',
      sortAccessor: (m) => m.volts ?? '',
      render: (m) => m.volts ?? '—',
    },
    {
      key: 'rpm',
      label: 'RPM',
      sortAccessor: (m) => m.rpm ?? '',
      render: (m) => m.rpm ?? '—',
    },
    {
      key: 'wire',
      label: 'Fio',
      sortAccessor: (m) => m.wire ?? '',
      render: (m) => m.wire ?? '—',
    },
    {
      key: 'actions',
      label: 'Ações',
      isAction: true,
      render: (m) => (
        <div
          style={{
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
          }}
        >
          <Link href={`/motors/${m.id}`} className="btn btn-secondary btn-sm">
            Abrir
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleDuplicate(m.id)}
            disabled={duplicateMutation.isPending}
          >
            Duplicar
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => handleDelete(m)}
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
          <h2>Histórico motores</h2>
          <p>Consulte, cadastre, duplique ou imprima fichas de bobinamento.</p>
        </div>
        <Link href="/motors/new" className="btn btn-primary">
          Nova ficha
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
            <label htmlFor="motor-search">Buscar</label>
            <Input
              id="motor-search"
              placeholder="O.S, marca, modelo, cv, RPM ou fio"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="fld" style={{ marginBottom: 0 }}>
            <label htmlFor="motor-filter-brand">Marca</label>
            <Input
              id="motor-filter-brand"
              placeholder="Ex.: WEG"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
            />
          </div>
          <div className="fld" style={{ marginBottom: 0 }}>
            <label htmlFor="motor-filter-cv">Cv</label>
            <Input
              id="motor-filter-cv"
              placeholder="Ex.: 25"
              value={cv}
              onChange={(e) => setCv(e.target.value)}
            />
          </div>
          <div className="fld" style={{ marginBottom: 0 }}>
            <label htmlFor="motor-filter-volts">Volts</label>
            <Input
              id="motor-filter-volts"
              placeholder="Ex.: 380-660"
              value={volts}
              onChange={(e) => setVolts(e.target.value)}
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

      {motorsQuery.isLoading ? (
        <div className="card">Carregando fichas de motores...</div>
      ) : motorsQuery.isError ? (
        <AlertCard
          variant="danger"
          title={translateApiError(motorsQuery.error)}
        />
      ) : (
        <DataTable
          rows={motorsQuery.data ?? []}
          columns={columns}
          rowKey={(row) => row.id}
          emptyMessage="Nenhuma ficha de motor encontrada."
          hasFilters={hasFilters}
          onClearFilters={handleClearFilters}
        />
      )}
    </div>
  );
}
