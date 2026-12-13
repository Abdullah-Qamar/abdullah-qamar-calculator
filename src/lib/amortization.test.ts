// Unit tests for the amortization engine. Each test names the acceptance criterion (AC) it
// covers in docs/user-stories.md. Worked examples E1–E5 are defined there too.
import { describe, expect, it } from 'vitest';
import { buildSchedule, maxPrepayment, monthlyPayment, type Loan } from './amortization.ts';
import { formatCents } from './money.ts';

const E1: Loan = { principalCents: 30_000_000, aprMilli: 6_500, months: 360 };
const E2: Loan = { principalCents: 2_500_000, aprMilli: 7_000, months: 60 };
const E3: Loan = { principalCents: 1_000_000, aprMilli: 0, months: 12 };
const E4: Loan = { principalCents: 100_000, aprMilli: 10_000, months: 360 };
const E5: Loan = { principalCents: 100_000, aprMilli: 12_000, months: 1 };

const $ = formatCents;

describe('US-1 monthly payment', () => {
  it('AC-1.1 E1 monthly payment is $1,896.20', () => {
    expect($(monthlyPayment(E1))).toBe('$1,896.20');
  });
  it('AC-1.2 E2 monthly payment is $495.03', () => {
    expect($(monthlyPayment(E2))).toBe('$495.03');
  });
  it('AC-1.3 E3 (0% APR) monthly payment is $833.33', () => {
    expect($(monthlyPayment(E3))).toBe('$833.33');
  });
  it('AC-1.4 E4 payment is stepped down to $8.77 (R4), final payment $22.61', () => {
    const s = buildSchedule(E4);
    expect($(s.monthlyPaymentCents)).toBe('$8.77');
    expect($(s.finalPaymentCents)).toBe('$22.61');
    expect(s.rows).toHaveLength(360);
  });
});

describe('US-2 summary figures', () => {
  it('AC-2.1 E1 summary', () => {
    const s = buildSchedule(E1);
    expect($(s.monthlyPaymentCents)).toBe('$1,896.20');
    expect($(s.finalPaymentCents)).toBe('$1,900.91');
    expect($(s.totalInterestCents)).toBe('$382,636.71');
    expect($(s.totalPaidCents)).toBe('$682,636.71');
    expect(s.rows).toHaveLength(360);
  });
  it('AC-2.2 E2 summary', () => {
    const s = buildSchedule(E2);
    expect($(s.monthlyPaymentCents)).toBe('$495.03');
    expect($(s.finalPaymentCents)).toBe('$495.05');
    expect($(s.totalInterestCents)).toBe('$4,701.82');
    expect($(s.totalPaidCents)).toBe('$29,701.82');
    expect(s.rows).toHaveLength(60);
  });
  it('AC-2.3 E3 summary', () => {
    const s = buildSchedule(E3);
    expect($(s.totalInterestCents)).toBe('$0.00');
    expect($(s.totalPaidCents)).toBe('$10,000.00');
    expect($(s.finalPaymentCents)).toBe('$833.37');
  });
  it('AC-2.4 E5 summary', () => {
    const s = buildSchedule(E5);
    expect($(s.monthlyPaymentCents)).toBe('$1,010.00');
    expect($(s.finalPaymentCents)).toBe('$1,010.00');
    expect($(s.totalInterestCents)).toBe('$10.00');
    expect(s.rows).toHaveLength(1);
  });
});

describe('US-3 schedule rows', () => {
  it('AC-3.2 E1 row 1', () => {
    const r = buildSchedule(E1).rows[0];
    expect(r.month).toBe(1);
    expect($(r.paymentCents)).toBe('$1,896.20');
    expect($(r.principalCents)).toBe('$271.20');
    expect($(r.interestCents)).toBe('$1,625.00');
    expect($(r.extraCents)).toBe('$0.00');
    expect($(r.balanceCents)).toBe('$299,728.80');
  });
  it('AC-3.3 E1 row 360', () => {
    const r = buildSchedule(E1).rows[359];
    expect(r.month).toBe(360);
    expect($(r.paymentCents)).toBe('$1,900.91');
    expect($(r.interestCents)).toBe('$10.24');
    expect($(r.principalCents)).toBe('$1,890.67');
    expect($(r.balanceCents)).toBe('$0.00');
  });
});

describe('US-4 prepayment', () => {
  const saved = (loan: Loan, month: number, amountCents: number) => {
    const base = buildSchedule(loan);
    const withP = buildSchedule(loan, { month, amountCents });
    return {
      base,
      withP,
      interestSaved: $(base.totalInterestCents - withP.totalInterestCents),
      monthsSaved: base.rows.length - withP.rows.length,
    };
  };

  it('AC-4.1 E1 + $20,000 in month 12', () => {
    const r = saved(E1, 12, 2_000_000);
    expect(r.interestSaved).toBe('$91,624.68');
    expect(r.monthsSaved).toBe(58);
    expect(r.base.rows).toHaveLength(360);
    expect(r.withP.rows).toHaveLength(302);
  });
  it('AC-4.2 E2 + $5,000 in month 12', () => {
    const r = saved(E2, 12, 500_000);
    expect(r.interestSaved).toBe('$1,383.88');
    expect(r.monthsSaved).toBe(12);
    expect(r.withP.rows).toHaveLength(48);
  });
  it('AC-4.3 E2 + the R7 maximum $20,672.55 in month 12 pays off in month 12', () => {
    const max = maxPrepayment(buildSchedule(E2), 12);
    expect($(max)).toBe('$20,672.55');
    const r = saved(E2, 12, max);
    expect(r.monthsSaved).toBe(48);
    expect(r.interestSaved).toBe('$3,088.91');
    expect(r.withP.rows).toHaveLength(12);
    expect(r.withP.rows[11].balanceCents).toBe(0);
  });
  it('AC-4.4 E1 + $100 in month 355 saves $2.75 and 0 months', () => {
    const r = saved(E1, 355, 10_000);
    expect(r.monthsSaved).toBe(0);
    expect(r.interestSaved).toBe('$2.75');
  });
  it('AC-4.5 E3 + $1,000 in month 6 saves $0.00 and 1 month', () => {
    const r = saved(E3, 6, 100_000);
    expect(r.interestSaved).toBe('$0.00');
    expect(r.monthsSaved).toBe(1);
  });
  it('AC-5.4 / AC-6.5 R7 maxima used by M19', () => {
    expect($(maxPrepayment(buildSchedule(E1), 12))).toBe('$296,646.88');
    expect(
      $(maxPrepayment(buildSchedule({ principalCents: 500_000, aprMilli: 7_000, months: 60 }), 12)),
    ).toBe('$4,134.46');
  });
});

// Invariants over a spread of loans, with and without a prepayment.
describe('schedule invariants (AC-2.6, AC-3.4, AC-3.5, AC-4.8, R4, R5)', () => {
  const loans: Loan[] = [E1, E2, E3, E4, E5];
  // A deterministic pseudo-random sweep across the full input ranges.
  let seed = 42;
  const rand = (n: number) => {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
    return seed % n;
  };
  for (let i = 0; i < 300; i++) {
    loans.push({
      principalCents: 100_000 + rand(10_000_000_000 - 100_000 + 1),
      aprMilli: rand(36_001),
      months: 1 + rand(360),
    });
  }
  // Edge corners of the input ranges.
  for (const principalCents of [100_000, 10_000_000_000]) {
    for (const aprMilli of [0, 1, 36_000]) {
      for (const months of [1, 2, 359, 360]) loans.push({ principalCents, aprMilli, months });
    }
  }

  const check = (loan: Loan, prepay?: { month: number; amountCents: number }) => {
    const s = buildSchedule(loan, prepay);
    let prev = loan.principalCents;
    let principal = 0;
    let extra = 0;
    let interest = 0;
    let paid = 0;
    for (const r of s.rows) {
      for (const v of Object.values(r)) expect(Number.isSafeInteger(v)).toBe(true);
      expect(r.principalCents + r.interestCents).toBe(r.paymentCents); // AC-3.5
      expect(r.balanceCents).toBe(prev - r.principalCents - r.extraCents); // AC-3.5
      expect(r.balanceCents).toBeGreaterThanOrEqual(0);
      prev = r.balanceCents;
      principal += r.principalCents;
      extra += r.extraCents;
      interest += r.interestCents;
      paid += r.paymentCents + r.extraCents;
    }
    expect(s.rows[s.rows.length - 1].balanceCents).toBe(0); // R5
    expect(principal + extra).toBe(loan.principalCents); // AC-3.4 / AC-4.8
    expect(interest).toBe(s.totalInterestCents); // AC-3.4
    expect(paid).toBe(s.totalPaidCents); // AC-3.4 / AC-4.8
    expect(s.totalPaidCents).toBe(loan.principalCents + s.totalInterestCents); // AC-2.6
    return s;
  };

  it('holds for every loan, and the baseline lasts exactly the term (R4)', () => {
    for (const loan of loans) {
      const base = check(loan);
      expect(base.rows).toHaveLength(loan.months);
      if (loan.months > 1) {
        const month = 1 + rand(loan.months - 1);
        const max = maxPrepayment(base, month);
        const withP = check(loan, { month, amountCents: 1 + rand(max) });
        expect(withP.monthlyPaymentCents).toBe(base.monthlyPaymentCents); // R6
        expect(withP.rows.length).toBeLessThanOrEqual(base.rows.length);
        expect(withP.totalInterestCents).toBeLessThanOrEqual(base.totalInterestCents);
        // R7: prepaying exactly the maximum pays the loan off in that month.
        expect(check(loan, { month, amountCents: max }).rows).toHaveLength(month);
      }
    }
  });
});
