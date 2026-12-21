'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { AlertCard } from '@/components/molecules/AlertCard';
import {
  useCompanySettings,
  useUpdateCompanySettings,
} from '@/features/company/use-company-settings';
import { translateApiError } from '@/lib/api-errors';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de logo.'));
    reader.readAsDataURL(file);
  });
}

export default function CompanySettingsPage() {
  const companyQuery = useCompanySettings();
  const updateMutation = useUpdateCompanySettings();

  const [cnpj, setCnpj] = useState('');
  const [address, setAddress] = useState('');
  const [cep, setCep] = useState('');
  const [phone, setPhone] = useState('');
  const [technicalResponsible, setTechnicalResponsible] = useState('');
  const [city, setCity] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (companyQuery.data) {
      setCnpj(companyQuery.data.cnpj);
      setAddress(companyQuery.data.address);
      setCep(companyQuery.data.cep);
      setPhone(companyQuery.data.phone);
      setTechnicalResponsible(companyQuery.data.technicalResponsible);
      setCity(companyQuery.data.city);
      setLogoDataUrl(companyQuery.data.logoDataUrl);
    }
  }, [companyQuery.data]);

  const handleLogoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setLogoDataUrl(dataUrl);
    } catch {
      setFeedback({
        variant: 'danger',
        message: 'Não foi possível ler a imagem da logo.',
      });
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);

    updateMutation.mutate(
      {
        cnpj,
        address,
        cep,
        phone,
        technicalResponsible,
        city,
        logoDataUrl,
      },
      {
        onSuccess: () => {
          setFeedback({
            variant: 'success',
            message: 'Dados da empresa salvos com sucesso.',
          });
        },
        onError: (err) => {
          setFeedback({
            variant: 'danger',
            message: translateApiError(err),
          });
        },
      },
    );
  };

  if (companyQuery.isLoading) {
    return <div className="card">Carregando dados da empresa...</div>;
  }

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="report-head">
        <div>
          <h2>Dados da empresa</h2>
          <p>
            Essas informações aparecem automaticamente no cabeçalho de todos os
            relatórios gerados.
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

      <form className="card" onSubmit={handleSubmit}>
        <div className="fld">
          <label htmlFor="emp-cnpj">CNPJ</label>
          <Input
            id="emp-cnpj"
            value={cnpj}
            onChange={(e) => setCnpj(e.target.value)}
            required
          />
        </div>
        <div className="fld">
          <label htmlFor="emp-end">Endereço</label>
          <Input
            id="emp-end"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />
        </div>
        <div className="fld">
          <label htmlFor="emp-cep">CEP</label>
          <Input
            id="emp-cep"
            value={cep}
            onChange={(e) => setCep(e.target.value)}
            required
          />
        </div>
        <div className="fld">
          <label htmlFor="emp-fone">Telefone</label>
          <Input
            id="emp-fone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>
        <div className="fld">
          <label htmlFor="emp-resp">Responsável técnico</label>
          <Input
            id="emp-resp"
            value={technicalResponsible}
            onChange={(e) => setTechnicalResponsible(e.target.value)}
            required
          />
        </div>
        <div className="fld">
          <label htmlFor="emp-cid">Cidade (na data)</label>
          <Input
            id="emp-cid"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
          />
        </div>
        <div className="fld">
          <label htmlFor="emp-logo">Logo</label>
          <input
            id="emp-logo"
            type="file"
            accept="image/*"
            onChange={handleLogoChange}
          />
          {logoDataUrl ? (
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
              <img
                src={logoDataUrl}
                alt="Prévia da logo"
                style={{ maxHeight: 64, borderRadius: 6, border: '1px solid var(--bd)' }}
              />
              <Button
                variant="danger"
                size="sm"
                onClick={() => setLogoDataUrl(null)}
              >
                Usar logo padrão
              </Button>
            </div>
          ) : (
            <p className="hint" style={{ marginTop: 6 }}>
              Sem logo customizada — será usada a logo padrão HEB ELETROBOMBA.
            </p>
          )}
        </div>

        <div style={{ marginTop: 16 }}>
          <Button
            type="submit"
            variant="primary"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? 'Salvando...' : 'Salvar dados da empresa'}
          </Button>
        </div>
      </form>
    </div>
  );
}
