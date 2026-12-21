const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export function getTodayIsoDate(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatReportLongDate(isoDate: string, city: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, monthStr, dayStr] = parts;
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);
  const monthName = MESES[monthIdx] ?? '';
  if (!monthName || !Number.isFinite(day)) return isoDate;
  const prefix = city.trim() ? `${city.trim()} ` : '';
  return `${prefix}${day} de ${monthName} de ${year}`;
}

export function formatBrl(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `R$ ${safe.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function computeItemsTotal(
  items: Array<{ unitCost: number | string }>,
): number {
  const total = items.reduce((acc, item) => {
    const n = typeof item.unitCost === 'number' ? item.unitCost : Number(item.unitCost);
    return acc + (Number.isFinite(n) ? n : 0);
  }, 0);
  return Math.round((total + Number.EPSILON) * 100) / 100;
}
