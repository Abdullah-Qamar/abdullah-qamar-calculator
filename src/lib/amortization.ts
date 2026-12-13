// Fixed-rate amortization in whole cents. Rule numbers (R1–R9) refer to docs/user-stories.md.

import { divRoundHalfUp } from './money.ts';

/** APR is stored in thousandths of a percent: 6.5% -> 6500, 6.125% -> 6125. */
export interface Loan {
  principalCents: number;
  aprMilli: number;
  months: number;
}

export interface Prepayment {
  /** Payment number (1-based) after whose regular payment the extra amount is applied (R6). */
  month: number;
  amountCents: number;
}

export interface Row {
  month: number;
  paymentCents: number;
  principalCents: number;
  interestCents: number;
  extraCents: number;
  balanceCents: number;
}

export interface Schedule {
  monthlyPaymentCents: number;
  finalPaymentCents: number;
  totalInterestCents: number;
  /** Regular payments plus any extra payment. */
  totalPaidCents: number;
  rows: Row[];
}

// Percent (100) x thousandths (1000) x months per year (12).
const RATE_DENOMINATOR = 1_200_000;

/** One month's interest on a balance, rounded half-up to the cent (R2). */
export function monthlyInterest(balanceCents: number, aprMilli: number): number {
  return divRoundHalfUp(balanceCents * aprMilli, RATE_DENOMINATOR);
}

/**
 * The payment from the standard formula P·r / (1 − (1 + r)^−n), before the R4 step-down (R3).
 * At 0% APR the formula divides by zero, so the payment is simply principal ÷ months.
 * This is the only floating-point step; its result is rounded to whole cents and every later
 * step (interest, balances) is exact integer arithmetic.
 */
function formulaPayment({ principalCents, aprMilli, months }: Loan): number {
  if (aprMilli === 0) return divRoundHalfUp(principalCents, months);
  const r = aprMilli / RATE_DENOMINATOR;
  return Math.round((principalCents * r) / (1 - Math.pow(1 + r, -months)));
}

/**
 * Runs the loan month by month with a fixed regular payment. A month is the final payment when
 * it is the last month of the term, or when the remaining balance plus interest is no more
 * than the regular payment (the loan is paid off early, for example after a prepayment). The
 * final payment is balance + interest, so the leftover cents from rounding land there and the
 * balance ends at exactly 0 (R5).
 */
function simulate(loan: Loan, paymentCents: number, prepayment?: Prepayment): Row[] {
  const rows: Row[] = [];
  let balance = loan.principalCents;
  for (let month = 1; balance > 0 && month <= loan.months; month++) {
    const interest = monthlyInterest(balance, loan.aprMilli);
    if (month === loan.months || balance + interest <= paymentCents) {
      // Final payment: whatever is left plus this month's interest (R5).
      rows.push({
        month,
        paymentCents: balance + interest,
        principalCents: balance,
        interestCents: interest,
        extraCents: 0,
        balanceCents: 0,
      });
      break;
    }
    const principal = paymentCents - interest;
    balance -= principal;
    const extra = prepayment && prepayment.month === month ? prepayment.amountCents : 0;
    balance -= extra;
    rows.push({
      month,
      paymentCents,
      principalCents: principal,
      interestCents: interest,
      extraCents: extra,
      balanceCents: balance,
    });
  }
  return rows;
}

function summarize(paymentCents: number, rows: Row[]): Schedule {
  let interest = 0;
  let paid = 0;
  for (const row of rows) {
    interest += row.interestCents;
    paid += row.paymentCents + row.extraCents;
  }
  return {
    monthlyPaymentCents: paymentCents,
    finalPaymentCents: rows[rows.length - 1].paymentCents,
    totalInterestCents: interest,
    totalPaidCents: paid,
    rows,
  };
}

/**
 * The monthly payment after the R4 step-down, so the schedule lasts the full term. Rounding the
 * formula payment up can pay a small loan off a month early (E4: $8.78 ends in month 359), so
 * the payment drops a cent at a time until the schedule has exactly `months` payments. In
 * practice this runs once or not at all.
 */
export function monthlyPayment(loan: Loan): number {
  let payment = formulaPayment(loan);
  while (payment > 1 && simulate(loan, payment).length < loan.months) payment -= 1;
  return payment;
}

export function buildSchedule(loan: Loan, prepayment?: Prepayment): Schedule {
  const payment = monthlyPayment(loan);
  return summarize(payment, simulate(loan, payment, prepayment));
}

/** The most that can be prepaid in month k: the balance after that month's regular payment (R7). */
export function maxPrepayment(baseline: Schedule, month: number): number {
  return baseline.rows[month - 1]?.balanceCents ?? 0;
}
