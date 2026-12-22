'use client';

import {
  MOTOR_SHEET_FIELDS,
  type MotorFieldKey,
} from '@/features/motors/motor-fields';
import type { CompanySettings } from '@/types/contracts';

export interface MotorSheetProps {
  company: Pick<CompanySettings, 'logoDataUrl'>;
  values: Record<MotorFieldKey, string>;
}

function DefaultHebLogo() {
  return (
    <svg viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg" aria-label="HEB Eletro Bombas">
      <circle cx="100" cy="42" r="34" fill="none" stroke="#4d8a55" strokeWidth="9" />
      <text
        x="100"
        y="54"
        textAnchor="middle"
        fontFamily="Arial"
        fontWeight="900"
        fontStyle="italic"
        fontSize="34"
        fill="#4d8a55"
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
        fill="#1e3a22"
      >
        ELETRO BOMBAS
      </text>
    </svg>
  );
}

export function MotorSheet({ company, values }: MotorSheetProps) {
  return (
    <div className="sheet motor-sheet">
      <div className="motor-sheet-banner">
        <div className="lg">
          {company.logoDataUrl ? (
            <img src={company.logoDataUrl} alt="Logo da empresa" />
          ) : (
            <DefaultHebLogo />
          )}
        </div>
      </div>

      <h3 className="motor-sheet-title">Dados de Bobinamento de motores</h3>

      <table className="motor-sheet-table">
        <tbody>
          {MOTOR_SHEET_FIELDS.map((field) => (
            <tr key={field.key}>
              <th scope="row">{field.label}</th>
              <td>{values[field.key]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="motor-sheet-obs">
        <strong>OBS ;</strong>
        <div>{values.notes}</div>
      </div>
    </div>
  );
}
