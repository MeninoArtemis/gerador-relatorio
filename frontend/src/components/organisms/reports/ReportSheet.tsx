'use client';

import {
  computeItemsTotal,
  formatBrl,
  formatReportLongDate,
} from '@/features/reports/report-formatters';
import type { CompanySettings } from '@/types/contracts';

export interface ReportSheetItem {
  quantity: string;
  description: string;
  unitCost: number | string;
}

export interface ReportSheetProps {
  company: Pick<
    CompanySettings,
    | 'cnpj'
    | 'address'
    | 'cep'
    | 'phone'
    | 'technicalResponsible'
    | 'city'
    | 'logoDataUrl'
  >;
  reportDate: string;
  customer: string;
  serviceOrder: string;
  componentId: string;
  photo1DataUrl: string | null;
  photo2DataUrl: string | null;
  items: ReportSheetItem[];
}

function DefaultHebLogo() {
  return (
    <svg viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg" aria-label="HEB Eletrobomba">
      <circle cx="100" cy="42" r="34" fill="none" stroke="#1b7a2e" strokeWidth="9" />
      <text
        x="100"
        y="54"
        textAnchor="middle"
        fontFamily="Arial"
        fontWeight="900"
        fontStyle="italic"
        fontSize="34"
        fill="#1b7a2e"
      >
        HEB
      </text>
      <text
        x="100"
        y="102"
        textAnchor="middle"
        fontFamily="Arial"
        fontWeight="700"
        fontSize="20"
        fill="#0f3d1c"
      >
        ELETROBOMBA
      </text>
    </svg>
  );
}

export function ReportSheet({
  company,
  reportDate,
  customer,
  serviceOrder,
  componentId,
  photo1DataUrl,
  photo2DataUrl,
  items,
}: ReportSheetProps) {
  const total = computeItemsTotal(items);
  const blankCount = Math.max(0, 6 - items.length);

  return (
    <div className="sheet">
      <div className="hd">
        <div className="lg">
          {company.logoDataUrl ? (
            <img src={company.logoDataUrl} alt="Logo da empresa" />
          ) : (
            <DefaultHebLogo />
          )}
        </div>
        <div className="in">
          CNPJ: {company.cnpj}
          <br />
          {company.address}
          <br />
          CEP {company.cep}
          <br />
          Fone: {company.phone}
          <br />
          Responsável Técnico: {company.technicalResponsible}
        </div>
      </div>

      <div className="dt">{formatReportLongDate(reportDate, company.city)}</div>
      <div className="tt">RELATÓRIO INICIAL REBOBINAMENTO DE MOTORES ELÉTRICOS</div>

      <div className="meta">
        CLIENTE: <b>{customer}</b>
        <br />
        ORDEM DE SERVIÇO: <b>{serviceOrder}</b>
        <br />
        IDENTIFICAÇÃO DO COMPONENTE: <b>{componentId}</b>
      </div>

      <div className="photos">
        <div>
          {photo1DataUrl ? <img src={photo1DataUrl} alt="Foto 1" /> : null}
        </div>
        <div>
          {photo2DataUrl ? <img src={photo2DataUrl} alt="Foto 2" /> : null}
        </div>
      </div>

      <div className="subt">Parecer Geral (Serviços Sugeridos)</div>
      <table>
        <thead>
          <tr>
            <th style={{ width: '20%' }}>Quantidade</th>
            <th>Descrição</th>
            <th style={{ width: '22%' }}>Custo Real</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => {
            const hasValue =
              item.unitCost !== '' &&
              item.unitCost !== null &&
              item.unitCost !== undefined;
            const numericValue = Number(item.unitCost) || 0;

            return (
              <tr key={idx}>
                <td className="q">{item.quantity}</td>
                <td>{item.description}</td>
                <td className="v">{hasValue ? formatBrl(numericValue) : ''}</td>
              </tr>
            );
          })}
          {Array.from({ length: blankCount }).map((_, idx) => (
            <tr key={`blank-${idx}`}>
              <td />
              <td />
              <td />
            </tr>
          ))}
          <tr className="tot">
            <td />
            <td />
            <td className="v">{formatBrl(total)}</td>
          </tr>
        </tbody>
      </table>

      <div className="sg">Assinatura do cliente</div>
    </div>
  );
}
