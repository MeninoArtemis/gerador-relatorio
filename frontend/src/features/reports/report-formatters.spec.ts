import { describe, expect, it } from 'vitest';
import {
  computeItemsTotal,
  formatBrl,
  formatReportLongDate,
} from './report-formatters';

describe('report-formatters', () => {
  it('formats long date with city matching index.html convention', () => {
    expect(formatReportLongDate('2026-12-21', 'Campina Grande')).toBe(
      'Campina Grande 21 de Dezembro de 2026',
    );
    expect(formatReportLongDate('2026-01-05', '')).toBe(
      '5 de Janeiro de 2026',
    );
  });

  it('formats BRL currency and sums item costs accurately', () => {
    const total = computeItemsTotal([
      { unitCost: 3000 },
      { unitCost: 200.5 },
      { unitCost: '340.25' },
      { unitCost: '' },
    ]);

    expect(total).toBe(3540.75);
    expect(formatBrl(total)).toContain('3.540,75');
  });
});
