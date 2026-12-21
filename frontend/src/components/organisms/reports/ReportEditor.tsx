'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { AlertCard } from '@/components/molecules/AlertCard';
import { useCompanySettings } from '@/features/company/use-company-settings';
import {
  computeItemsTotal,
  formatBrl,
  getTodayIsoDate,
} from '@/features/reports/report-formatters';
import {
  useCreateReport,
  useUpdateReport,
} from '@/features/reports/use-reports';
import { translateApiError } from '@/lib/api-errors';
import type {
  CompanySettings,
  ReportStatus,
  RewindReport,
} from '@/types/contracts';
import { ReportSheet, type ReportSheetItem } from './ReportSheet';

const DEFAULT_COMPANY: CompanySettings = {
  id: null,
  cnpj: '38.585.501/0001-87',
  address: 'Av. José Amâncio Landriand - Liberdade - 629 - Liberdade',
  cep: '58660-000',
  phone: '(83) 3326-6362',
  technicalResponsible: 'Cristiena Barbosa Santos',
  city: 'Campina Grande',
  logoDataUrl: null,
  updatedAt: null,
};

const INITIAL_ITEMS: ReportSheetItem[] = [
  { quantity: '01', description: 'Bobinamento', unitCost: 3000 },
  { quantity: '02', description: 'Rolamento 6309/6208', unitCost: 200 },
  { quantity: '01', description: 'Tampa defletora', unitCost: 340 },
];

export interface ReportEditorProps {
  initialReport?: RewindReport;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
    reader.readAsDataURL(file);
  });
}

export function ReportEditor({ initialReport }: ReportEditorProps) {
  const router = useRouter();
  const companyQuery = useCompanySettings();
  const createMutation = useCreateReport();
  const updateMutation = useUpdateReport(initialReport?.id ?? '');

  const isEditing = Boolean(initialReport);

  const [reportDate, setReportDate] = useState(
    initialReport?.reportDate || getTodayIsoDate(),
  );
  const [customer, setCustomer] = useState(
    initialReport?.customer ?? 'Anderson Souza',
  );
  const [serviceOrder, setServiceOrder] = useState(
    initialReport?.serviceOrder ?? '97276',
  );
  const [componentId, setComponentId] = useState(
    initialReport?.componentId ?? 'Motor 20 cv 4 Polos',
  );
  const [photo1DataUrl, setPhoto1DataUrl] = useState<string | null>(
    initialReport?.photo1DataUrl ?? null,
  );
  const [photo2DataUrl, setPhoto2DataUrl] = useState<string | null>(
    initialReport?.photo2DataUrl ?? null,
  );
  const [items, setItems] = useState<ReportSheetItem[]>(
    initialReport?.items?.length
      ? initialReport.items.map((it) => ({
          quantity: it.quantity,
          description: it.description,
          unitCost: it.unitCost,
        }))
      : INITIAL_ITEMS,
  );
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  const itemRefs = useRef<Array<HTMLInputElement | null>>([]);
  const shouldFocusLastRef = useRef(false);

  useEffect(() => {
    if (shouldFocusLastRef.current && items.length > 0) {
      shouldFocusLastRef.current = false;
      itemRefs.current[items.length - 1]?.focus();
    }
  }, [items.length]);

  const company = companyQuery.data ?? DEFAULT_COMPANY;
  const total = computeItemsTotal(items);
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handlePhotoChange = async (
    slot: 1 | 2,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (slot === 1) setPhoto1DataUrl(dataUrl);
      else setPhoto2DataUrl(dataUrl);
    } catch {
      setFeedback({
        variant: 'danger',
        message: 'Não foi possível ler a imagem selecionada.',
      });
    }
  };

  const handleItemChange = (
    index: number,
    field: keyof ReportSheetItem,
    value: string,
  ) => {
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        if (field === 'unitCost') {
          return { ...item, unitCost: value === '' ? '' : Number(value) };
        }
        return { ...item, [field]: value };
      }),
    );
  };

  const handleAddItem = () => {
    shouldFocusLastRef.current = true;
    setItems((prev) => [...prev, { quantity: '01', description: '', unitCost: '' }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = (status: ReportStatus) => {
    setFeedback(null);

    if (!customer.trim() || !serviceOrder.trim() || !componentId.trim()) {
      setFeedback({
        variant: 'danger',
        message: 'Preencha Cliente, Ordem de serviço e Identificação do componente.',
      });
      return;
    }

    const payload = {
      reportDate,
      customer: customer.trim(),
      serviceOrder: serviceOrder.trim(),
      componentId: componentId.trim(),
      photo1DataUrl,
      photo2DataUrl,
      status,
      items: items.map((item) => ({
        quantity: item.quantity.trim() || '01',
        description: item.description.trim() || 'Serviço',
        unitCost: Number(item.unitCost) || 0,
      })),
    };

    if (isEditing && initialReport) {
      updateMutation.mutate(payload, {
        onSuccess: () => {
          setFeedback({
            variant: 'success',
            message:
              status === 'DRAFT'
                ? 'Rascunho atualizado com sucesso.'
                : 'Relatório atualizado com sucesso.',
          });
        },
        onError: (err) => {
          setFeedback({
            variant: 'danger',
            message: translateApiError(err),
          });
        },
      });
    } else {
      createMutation.mutate(payload, {
        onSuccess: (created) => {
          router.replace(`/reports/${created.id}`);
        },
        onError: (err) => {
          setFeedback({
            variant: 'danger',
            message: translateApiError(err),
          });
        },
      });
    }
  };

  return (
    <div>
      <div className="report-head">
        <div>
          <h2>
            {isEditing
              ? `Relatório OS ${initialReport?.serviceOrder}`
              : 'Novo relatório inicial'}
          </h2>
          <p>
            Preencha os dados e confira o documento ao lado. Para gerar o PDF,
            clique em Imprimir / Salvar PDF e escolha “Salvar como PDF”.
          </p>
        </div>
        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Button
            variant="secondary"
            onClick={() => handleSave('DRAFT')}
            disabled={isSaving}
          >
            Salvar rascunho
          </Button>
          <Button
            variant="primary"
            onClick={() => handleSave('FINALIZED')}
            disabled={isSaving}
          >
            {isSaving ? 'Salvando...' : 'Salvar relatório'}
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            Imprimir / Salvar PDF
          </Button>
        </div>
      </div>

      {feedback ? (
        <div className="no-print" style={{ marginBottom: 14 }}>
          {feedback.variant === 'danger' ? (
            <AlertCard variant="danger" title={feedback.message} />
          ) : (
            <div
              className="card"
              role="status"
              style={{
                borderColor: 'var(--gn)',
                background: 'var(--gn-soft)',
                color: 'var(--gn)',
                fontWeight: 600,
                padding: '12px 16px',
              }}
            >
              {feedback.message}
            </div>
          )}
        </div>
      ) : null}

      <div className="report-app">
        <form
          className="report-side"
          autoComplete="off"
          onSubmit={(e) => e.preventDefault()}
        >
          <section className="card">
            <h2>Dados do serviço</h2>
            <div className="fld">
              <label htmlFor="rep-data">Data</label>
              <Input
                id="rep-data"
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
              />
            </div>
            <div className="fld">
              <label htmlFor="rep-cliente">Cliente</label>
              <Input
                id="rep-cliente"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
              />
            </div>
            <div className="fld">
              <label htmlFor="rep-os">Ordem de serviço</label>
              <Input
                id="rep-os"
                value={serviceOrder}
                onChange={(e) => setServiceOrder(e.target.value)}
              />
            </div>
            <div className="fld">
              <label htmlFor="rep-comp">Identificação do componente</label>
              <Input
                id="rep-comp"
                value={componentId}
                onChange={(e) => setComponentId(e.target.value)}
              />
            </div>
          </section>

          <section className="card">
            <h2>Fotos</h2>
            <div className="fld">
              <label htmlFor="rep-f1">Foto 1</label>
              <input
                id="rep-f1"
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoChange(1, e)}
              />
              {photo1DataUrl ? (
                <div style={{ marginTop: 6 }}>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setPhoto1DataUrl(null)}
                  >
                    Remover Foto 1
                  </button>
                </div>
              ) : null}
            </div>

            <div className="fld">
              <label htmlFor="rep-f2">Foto 2</label>
              <input
                id="rep-f2"
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoChange(2, e)}
              />
              {photo2DataUrl ? (
                <div style={{ marginTop: 6 }}>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setPhoto2DataUrl(null)}
                  >
                    Remover Foto 2
                  </button>
                </div>
              ) : null}
            </div>
          </section>

          <section className="card">
            <h2>Serviços sugeridos</h2>
            <div>
              {items.map((item, idx) => (
                <div key={idx} className="report-item-row">
                  <Input
                    value={item.quantity}
                    aria-label="Quantidade"
                    onChange={(e) =>
                      handleItemChange(idx, 'quantity', e.target.value)
                    }
                  />
                  <Input
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    value={item.description}
                    aria-label="Descrição"
                    onChange={(e) =>
                      handleItemChange(idx, 'description', e.target.value)
                    }
                  />
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={item.unitCost}
                    aria-label="Valor"
                    onChange={(e) =>
                      handleItemChange(idx, 'unitCost', e.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    aria-label="Remover item"
                    onClick={() => handleRemoveItem(idx)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <Button variant="secondary" onClick={handleAddItem}>
              Adicionar item
            </Button>
            <div className="report-totprev" role="status" aria-live="polite">
              Total: <b>{formatBrl(total)}</b>
            </div>
          </section>
        </form>

        <div className="report-stage">
          <div className="report-sheetwrap">
            <ReportSheet
              company={company}
              reportDate={reportDate}
              customer={customer}
              serviceOrder={serviceOrder}
              componentId={componentId}
              photo1DataUrl={photo1DataUrl}
              photo2DataUrl={photo2DataUrl}
              items={items}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
