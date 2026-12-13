// Unit tests for grouping the schedule by loan year (US-3).
import { describe, expect, it } from 'vitest';
import { buildSchedule } from './amortization.ts';
import { groupByLoanYear, loanYearOf } from './yearGroups.ts';

const E1 = { principalCents: 30_000_000, aprMilli: 6_500, months: 360 };

describe('US-3 year groups', () => {
  it('AC-3.1 E1 has 30 loan years of 12 payments', () => {
    const groups = groupByLoanYear(buildSchedule(E1).rows);
    expect(groups).toHaveLength(30);
    expect(groups.every((g) => g.rows.length === 12)).toBe(true);
    expect(groups[0]).toMatchObject({ year: 1, firstMonth: 1, lastMonth: 12 });
    expect(groups[29]).toMatchObject({ year: 30, firstMonth: 349, lastMonth: 360 });
  });
  it('AC-3.8 each year sums its rows and ends at the last balance', () => {
    const s = buildSchedule(E1, { month: 12, amountCents: 2_000_000 });
    for (const g of groupByLoanYear(s.rows)) {
      const sum = (k: 'paymentCents' | 'principalCents' | 'interestCents' | 'extraCents') =>
        g.rows.reduce((t, r) => t + r[k], 0);
      expect(g.paymentCents).toBe(sum('paymentCents'));
      expect(g.principalCents).toBe(sum('principalCents'));
      expect(g.interestCents).toBe(sum('interestCents'));
      expect(g.extraCents).toBe(sum('extraCents'));
      expect(g.endBalanceCents).toBe(g.rows[g.rows.length - 1].balanceCents);
    }
  });
  it('AC-3.7 loanYearOf maps payments to loan years', () => {
    expect([1, 12, 13, 24, 25, 360].map(loanYearOf)).toEqual([1, 1, 2, 2, 3, 30]);
  });
});
