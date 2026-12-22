'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Textarea } from '@/components/atoms/Textarea';
import { AlertCard } from '@/components/molecules/AlertCard';
import { useCompanySettings } from '@/features/company/use-company-settings';
import {
  createEmptyMotorValues,
  MOTOR_FORM_SECTIONS,
  type MotorFieldKey,
} from '@/features/motors/motor-fields';
import {
  useCreateMotor,
  useUpdateMotor,
} from '@/features/motors/use-motors';
import { translateApiError } from '@/lib/api-errors';
import type { MotorWindingRecord, SaveMotorInput } from '@/types/contracts';
import { MotorSheet } from './MotorSheet';

export interface MotorEditorProps {
  initialMotor?: MotorWindingRecord;
}

function recordToFormValues(
  record?: MotorWindingRecord,
): Record<MotorFieldKey, string> {
  const values = createEmptyMotorValues();
  if (!record) return values;
  (Object.keys(values) as MotorFieldKey[]).forEach((key) => {
    values[key] = record[key] ?? '';
  });
  return values;
}

export function MotorEditor({ initialMotor }: MotorEditorProps) {
  const router = useRouter();
  const companyQuery = useCompanySettings();
  const createMutation = useCreateMotor();
  const updateMutation = useUpdateMotor(initialMotor?.id ?? '');
  const isEditing = Boolean(initialMotor);

  const [values, setValues] = useState<Record<MotorFieldKey, string>>(() =>
    recordToFormValues(initialMotor),
  );
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleChange = (key: MotorFieldKey, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    setFeedback(null);
    if (!values.serviceOrder.trim()) {
      setFeedback({
        variant: 'danger',
        message: 'Informe o número da O.S antes de salvar.',
      });
      return;
    }

    const payload: SaveMotorInput = {
      ...values,
      serviceOrder: values.serviceOrder.trim(),
    };

    if (isEditing && initialMotor) {
      updateMutation.mutate(payload, {
        onSuccess: () => {
          setFeedback({
            variant: 'success',
            message: 'Ficha de motor atualizada com sucesso.',
          });
        },
        onError: (err) => {
          setFeedback({
            variant: 'danger',
            message: translateApiError(err),
          });
        },
      });
      return;
    }

    createMutation.mutate(payload, {
      onSuccess: (created) => {
        router.replace(`/motors/${created.id}`);
      },
      onError: (err) => {
        setFeedback({
          variant: 'danger',
          message: translateApiError(err),
        });
      },
    });
  };

  return (
    <div>
      <div className="report-head">
        <div>
          <h2>
            {isEditing
              ? `Ficha motor O.S ${initialMotor?.serviceOrder}`
              : 'Nova ficha de bobinamento'}
          </h2>
          <p>
            Preencha os dados de bobinamento e confira a ficha ao lado. Clique
            em Imprimir / Salvar PDF para gerar a via da oficina.
          </p>
        </div>
        <div
          className="no-print"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}
        >
          <Link href="/motors" className="btn btn-secondary">
            Voltar
          </Link>
          <Button variant="primary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Salvando...' : 'Salvar ficha'}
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
          {MOTOR_FORM_SECTIONS.map((section) => (
            <section key={section.title} className="card">
              <h2>{section.title}</h2>
              {section.fields.map((field) => {
                const inputId = `motor-${field.key}`;
                return (
                  <div key={field.key} className="fld">
                    <label htmlFor={inputId}>
                      {field.label}
                      {field.required ? ' *' : ''}
                    </label>
                    <Input
                      id={inputId}
                      value={values[field.key]}
                      placeholder={field.placeholder}
                      required={field.required}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                    />
                  </div>
                );
              })}
            </section>
          ))}

          <section className="card">
            <h2>Observações</h2>
            <div className="fld" style={{ marginBottom: 0 }}>
              <label htmlFor="motor-notes">OBS</label>
              <Textarea
                id="motor-notes"
                rows={4}
                placeholder="Anotações extras sobre o bobinamento..."
                value={values.notes}
                onChange={(e) => handleChange('notes', e.target.value)}
              />
            </div>
          </section>
        </form>

        <div className="report-stage">
          <div className="report-sheetwrap">
            <MotorSheet
              company={{ logoDataUrl: companyQuery.data?.logoDataUrl ?? null }}
              values={values}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
