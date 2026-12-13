// Groups a schedule into loan years (payments 1–12, 13–24, …) with a subtotal per year.
// Loan years rather than calendar years, so every group except the last has 12 payments
// whatever the first payment month is.

import type { Row } from './amortization.ts';

export interface YearGroup {
  /** 1-based loan year. */
  year: number;
  firstMonth: number;
  lastMonth: number;
  rows: Row[];
  paymentCents: number;
  principalCents: number;
  interestCents: number;
  extraCents: number;
  /** Balance after the last payment in this year. */
  endBalanceCents: number;
}

export function groupByLoanYear(rows: Row[]): YearGroup[] {
  const groups: YearGroup[] = [];
  for (const row of rows) {
    const year = Math.ceil(row.month / 12);
    let group = groups[groups.length - 1];
    if (!group || group.year !== year) {
      group = {
        year,
        firstMonth: row.month,
        lastMonth: row.month,
        rows: [],
        paymentCents: 0,
        principalCents: 0,
        interestCents: 0,
        extraCents: 0,
        endBalanceCents: 0,
      };
      groups.push(group);
    }
    group.rows.push(row);
    group.lastMonth = row.month;
    group.paymentCents += row.paymentCents;
    group.principalCents += row.principalCents;
    group.interestCents += row.interestCents;
    group.extraCents += row.extraCents;
    group.endBalanceCents = row.balanceCents;
  }
  return groups;
}

/** The loan year that contains payment number m. */
export function loanYearOf(month: number): number {
  return Math.ceil(month / 12);
}
