import type { SaveMotorInput } from '@/types/contracts';

export type MotorFieldKey = keyof SaveMotorInput;

export interface MotorFieldDefinition {
  key: MotorFieldKey;
  label: string;
  placeholder?: string;
  required?: boolean;
}

export interface MotorFormSection {
  title: string;
  fields: MotorFieldDefinition[];
}

export const MOTOR_SHEET_FIELDS: MotorFieldDefinition[] = [
  { key: 'serviceOrder', label: 'O.S', placeholder: '966-26', required: true },
  { key: 'brand', label: 'Marca', placeholder: 'WEG' },
  { key: 'model', label: 'Modelo', placeholder: 'W22' },
  { key: 'cv', label: 'Cv', placeholder: '25' },
  { key: 'volts', label: 'Volts', placeholder: '380-660' },
  { key: 'amperes', label: 'Amperes' },
  { key: 'rpm', label: 'RPM', placeholder: '1770' },
  { key: 'hz', label: 'Hz', placeholder: '60' },
  { key: 'insulation', label: 'Isolação', placeholder: 'F' },
  { key: 'ip', label: 'IP', placeholder: '55' },
  { key: 'es', label: 'E.S' },
  { key: 'coreLength', label: 'C.pacote', placeholder: '200' },
  { key: 'coreDiameter', label: 'D.pacotes', placeholder: '175' },
  { key: 'slots', label: 'N.ranhuras', placeholder: '48' },
  { key: 'noLoadAmp', label: 'Amp v.' },
  { key: 'pitch', label: 'Passe', placeholder: '10-12-14-16' },
  { key: 'turns', label: 'Espiras', placeholder: '25' },
  { key: 'wire', label: 'Fio', placeholder: '2x19-1x21' },
  { key: 'seriesConnection', label: 'Ligação série' },
  { key: 'parallelConnection', label: 'Ligação paralelo', placeholder: 'TRIANGULO' },
  { key: 'terminals', label: 'Terminais', placeholder: '3' },
  { key: 'weightM', label: 'Peso M' },
  { key: 'groupB', label: 'Grupo B', placeholder: '6' },
  { key: 'coilsPerGroup', label: 'B.Grupo', placeholder: '4' },
];

export const MOTOR_FORM_SECTIONS: MotorFormSection[] = [
  {
    title: 'Identificação',
    fields: MOTOR_SHEET_FIELDS.slice(0, 3),
  },
  {
    title: 'Placa do motor',
    fields: MOTOR_SHEET_FIELDS.slice(3, 11),
  },
  {
    title: 'Medidas / Pacote',
    fields: MOTOR_SHEET_FIELDS.slice(11, 15),
  },
  {
    title: 'Bobinamento',
    fields: MOTOR_SHEET_FIELDS.slice(15, 18),
  },
  {
    title: 'Ligação e acabamento',
    fields: MOTOR_SHEET_FIELDS.slice(18, 24),
  },
];

export function createEmptyMotorValues(): Record<MotorFieldKey, string> {
  return {
    serviceOrder: '',
    brand: '',
    model: '',
    cv: '',
    volts: '',
    amperes: '',
    rpm: '',
    hz: '',
    insulation: '',
    ip: '',
    es: '',
    coreLength: '',
    coreDiameter: '',
    slots: '',
    noLoadAmp: '',
    pitch: '',
    turns: '',
    wire: '',
    seriesConnection: '',
    parallelConnection: '',
    terminals: '',
    weightM: '',
    groupB: '',
    coilsPerGroup: '',
    notes: '',
  };
}
