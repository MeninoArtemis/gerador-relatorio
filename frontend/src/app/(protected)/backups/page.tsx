'use client';

import { useState, type ChangeEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { AlertCard } from '@/components/molecules/AlertCard';
import {
  useExportBackup,
  useImportBackup,
  useResetBackup,
} from '@/features/backups/use-backups';
import { translateApiError } from '@/lib/api-errors';
import type { BackupPayload } from '@/types/contracts';

export default function BackupsPage() {
  const exportMutation = useExportBackup();
  const importMutation = useImportBackup();
  const resetMutation = useResetBackup();

  const [confirmText, setConfirmText] = useState('');
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  const handleExport = () => {
    setFeedback(null);
    exportMutation.mutate(undefined, {
      onSuccess: (data) => {
        const blob = new Blob([JSON.stringify(data, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `eletrobomba-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setFeedback({
          variant: 'success',
          message: `Backup exportado (${data.reports.length} relatórios).`,
        });
      },
      onError: (err) => {
        setFeedback({ variant: 'danger', message: translateApiError(err) });
      },
    });
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      importMutation.mutate(parsed, {
        onSuccess: (res) => {
          setFeedback({
            variant: 'success',
            message: `Backup importado: ${res.importedReports} relatórios restaurados.`,
          });
        },
        onError: (err) => {
          setFeedback({ variant: 'danger', message: translateApiError(err) });
        },
      });
    } catch {
      setFeedback({
        variant: 'danger',
        message: 'Arquivo JSON inválido para importação.',
      });
    }
  };

  const handleReset = () => {
    setFeedback(null);
    resetMutation.mutate(confirmText, {
      onSuccess: (res) => {
        setConfirmText('');
        setFeedback({
          variant: 'success',
          message: `${res.deletedReports} relatórios removidos.`,
        });
      },
      onError: (err) => {
        setFeedback({ variant: 'danger', message: translateApiError(err) });
      },
    });
  };

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="report-head">
        <div>
          <h2>Backup e restauração</h2>
          <p>
            Exporte ou restaure todos os relatórios e configurações da empresa
            em formato JSON.
          </p>
        </div>
      </div>

      {feedback ? (
        <div style={{ marginBottom: 14 }}>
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

      <section className="card" style={{ marginBottom: 14 }}>
        <h2>Exportar dados</h2>
        <p className="hint" style={{ marginBottom: 12 }}>
          Gera um arquivo JSON completo com os dados da empresa e todos os
          relatórios salvos.
        </p>
        <Button
          variant="primary"
          onClick={handleExport}
          disabled={exportMutation.isPending}
        >
          {exportMutation.isPending ? 'Exportando...' : 'Baixar backup JSON'}
        </Button>
      </section>

      <section className="card" style={{ marginBottom: 14 }}>
        <h2>Importar backup</h2>
        <p className="hint" style={{ marginBottom: 12 }}>
          Substitui os relatórios atuais pelos dados do arquivo JSON selecionado.
        </p>
        <input
          type="file"
          accept="application/json,.json"
          onChange={handleImportFile}
          disabled={importMutation.isPending}
        />
      </section>

      <section className="card">
        <h2>Limpar relatórios</h2>
        <p className="hint" style={{ marginBottom: 10 }}>
          Para apagar todos os relatórios do banco, digite{' '}
          <b>APAGAR DADOS</b> abaixo e confirme.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Input
            placeholder="APAGAR DADOS"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            style={{ maxWidth: 260 }}
          />
          <Button
            variant="danger"
            onClick={handleReset}
            disabled={resetMutation.isPending || confirmText !== 'APAGAR DADOS'}
          >
            {resetMutation.isPending ? 'Apagando...' : 'Apagar todos os relatórios'}
          </Button>
        </div>
      </section>
    </div>
  );
}
