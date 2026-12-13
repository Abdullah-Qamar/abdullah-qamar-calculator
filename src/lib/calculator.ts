// Turns raw form text into either field errors or a computed result. Pure and UI-free.
// Message IDs (M0–M20) and input rules are defined in docs/user-stories.md.

import { buildSchedule, maxPrepayment, type Loan, type Schedule } from './amortization.ts';
import { formatCents } from './money.ts';

// Fixed messages, keyed by their ID in docs/user-stories.md. The two lowercase keys (m18, m19)
// are functions because their text includes a number from the inputs.
export const MESSAGES = {
  M0: 'Your monthly payment and totals will appear here.',
  M1: 'Enter a loan amount.',
  M2: 'Enter the loan amount as a number, like 250000.',
  M3: "Loan amount can't have more than 2 decimal places.",
  M4: 'Loan amount must be between $1,000 and $100,000,000.',
  M5: 'Enter an interest rate.',
  M6: 'Enter the interest rate as a number, like 6.5.',
  M7: "Interest rate can't have more than 3 decimal places.",
  M8: 'Interest rate must be between 0% and 36%.',
  M9: 'Enter a loan term.',
  M10: 'Loan term must be a whole number.',
  M11: 'Loan term must be between 1 and 30 years.',
  M12: 'Loan term must be between 1 and 360 months.',
  M13: 'Enter the month for this prepayment.',
  M14: 'Enter the prepayment amount.',
  M15: 'Enter the prepayment amount as a number, like 5000.',
  M16: "Prepayment can't have more than 2 decimal places.",
  M17: 'Prepayment must be more than $0.00.',
  m18: (maxMonth: number) => `Prepayment month must be a whole number from 1 to ${maxMonth}.`,
  m19: (month: number, max: string) => `The most you can prepay in month ${month} is ${max}.`,
  M20: "Prepayment isn't available for a 1-month loan.",
} as const;

export const MIN_LOAN_CENTS = 100_000;
export const MAX_LOAN_CENTS = 10_000_000_000;
export const MAX_APR_MILLI = 36_000;

export type TermUnit = 'years' | 'months';

export interface FormValues {
  amount: string;
  apr: string;
  term: string;
  termUnit: TermUnit;
  /** First payment month: 0 = January. */
  startMonth: number;
  startYear: number;
  prepayAmount: string;
  prepayMonth: string;
}

export type Field = 'amount' | 'apr' | 'term' | 'prepayAmount' | 'prepayMonth';
export type FieldErrors = Partial<Record<Field, string>>;

export interface Result {
  loan: Loan;
  baseline: Schedule;
  /** Present only when a valid prepayment is entered. */
  withPrepayment?: { month: number; amountCents: number; schedule: Schedule };
}

export interface Evaluation {
  errors: FieldErrors;
  result?: Result;
  /** True when the term is a valid 1-month loan, so prepayment is switched off (M20). */
  prepaymentDisabled: boolean;
}

type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

const NUMBER = /^-?(\d[\d,]*)?(\.\d+)?$/;

/** Parses a decimal string into an integer scaled by 10^places, or reports why it can't. */
function parseScaled(
  text: string,
  places: number,
  notNumber: string,
  tooManyPlaces: string,
): Parsed<number> {
  if (!NUMBER.test(text) || !/\d/.test(text)) return { ok: false, message: notNumber };
  const negative = text.startsWith('-');
  const [whole = '', fraction = ''] = text.replace(/^-/, '').replace(/,/g, '').split('.');
  if (fraction.length > places) return { ok: false, message: tooManyPlaces };
  const scaled = Number(whole || '0') * 10 ** places + Number(fraction.padEnd(places, '0') || '0');
  if (!Number.isSafeInteger(scaled)) return { ok: false, message: notNumber };
  return { ok: true, value: negative ? -scaled : scaled };
}

function parseMoney(raw: string, notNumber: string, tooManyPlaces: string): Parsed<number> {
  return parseScaled(raw.trim().replace(/^\$/, ''), 2, notNumber, tooManyPlaces);
}

/**
 * Tidies a money field when the user leaves it: "300000" becomes "300,000" and "1234.5" becomes
 * "1,234.50". Anything that does not parse as a non-negative amount is returned unchanged, so its
 * error message still describes what the user typed.
 */
export function formatAmountInput(raw: string): string {
  const parsed = parseMoney(raw, '', '');
  if (raw.trim() === '' || !parsed.ok || parsed.value < 0) return raw;
  const whole = Math.floor(parsed.value / 100).toLocaleString('en-US');
  const cents = parsed.value % 100;
  return cents === 0 ? whole : `${whole}.${String(cents).padStart(2, '0')}`;
}

export function parseAmount(raw: string): Parsed<number> {
  if (raw.trim() === '') return { ok: false, message: MESSAGES.M1 };
  const parsed = parseMoney(raw, MESSAGES.M2, MESSAGES.M3);
  if (!parsed.ok) return parsed;
  if (parsed.value < MIN_LOAN_CENTS || parsed.value > MAX_LOAN_CENTS) {
    return { ok: false, message: MESSAGES.M4 };
  }
  return parsed;
}

export function parseApr(raw: string): Parsed<number> {
  const text = raw.trim().replace(/%$/, '').trim();
  if (text === '') return { ok: false, message: MESSAGES.M5 };
  if (text.includes(',')) return { ok: false, message: MESSAGES.M6 };
  const parsed = parseScaled(text, 3, MESSAGES.M6, MESSAGES.M7);
  if (!parsed.ok) return parsed;
  if (parsed.value < 0 || parsed.value > MAX_APR_MILLI) return { ok: false, message: MESSAGES.M8 };
  return parsed;
}

/** Returns the term in months. */
export function parseTerm(raw: string, unit: TermUnit): Parsed<number> {
  const text = raw.trim();
  if (text === '') return { ok: false, message: MESSAGES.M9 };
  if (!/^-?\d+$/.test(text)) return { ok: false, message: MESSAGES.M10 };
  const n = Number(text);
  if (unit === 'years') {
    return n >= 1 && n <= 30 ? { ok: true, value: n * 12 } : { ok: false, message: MESSAGES.M11 };
  }
  return n >= 1 && n <= 360 ? { ok: true, value: n } : { ok: false, message: MESSAGES.M12 };
}

export function evaluate(values: FormValues): Evaluation {
  const errors: FieldErrors = {};
  const amount = parseAmount(values.amount);
  const apr = parseApr(values.apr);
  const term = parseTerm(values.term, values.termUnit);
  if (!amount.ok) errors.amount = amount.message;
  if (!apr.ok) errors.apr = apr.message;
  if (!term.ok) errors.term = term.message;

  const months = term.ok ? term.value : undefined;
  // A 1-month loan has no month to prepay in; the UI disables the fields and shows M20.
  const prepaymentDisabled = months === 1;

  const loan: Loan | undefined =
    amount.ok && apr.ok && term.ok
      ? { principalCents: amount.value, aprMilli: apr.value, months: term.value }
      : undefined;
  const baseline = loan ? buildSchedule(loan) : undefined;

  // Prepayment: optional. Only checked when at least one of its two fields has text.
  const hasAmount = values.prepayAmount.trim() !== '';
  const hasMonth = values.prepayMonth.trim() !== '';
  let prepayCents: number | undefined;
  let prepayMonth: number | undefined;

  if (!prepaymentDisabled && (hasAmount || hasMonth)) {
    if (!hasAmount) errors.prepayAmount = MESSAGES.M14;
    else {
      const parsed = parseMoney(values.prepayAmount, MESSAGES.M15, MESSAGES.M16);
      if (!parsed.ok) errors.prepayAmount = parsed.message;
      else if (parsed.value <= 0) errors.prepayAmount = MESSAGES.M17;
      else prepayCents = parsed.value;
    }

    if (!hasMonth) errors.prepayMonth = MESSAGES.M13;
    else if (months !== undefined) {
      const text = values.prepayMonth.trim();
      const k = /^\d+$/.test(text) ? Number(text) : NaN;
      if (Number.isInteger(k) && k >= 1 && k <= months - 1) prepayMonth = k;
      else errors.prepayMonth = MESSAGES.m18(months - 1);
    }

    if (baseline && prepayCents !== undefined && prepayMonth !== undefined) {
      const max = maxPrepayment(baseline, prepayMonth);
      if (prepayCents > max) {
        errors.prepayAmount = MESSAGES.m19(prepayMonth, formatCents(max));
        prepayCents = undefined;
      }
    }
  }

  if (!loan || !baseline) return { errors, prepaymentDisabled };

  const result: Result = { loan, baseline };
  if (prepayCents !== undefined && prepayMonth !== undefined) {
    result.withPrepayment = {
      month: prepayMonth,
      amountCents: prepayCents,
      schedule: buildSchedule(loan, { month: prepayMonth, amountCents: prepayCents }),
    };
  }
  return { errors, result, prepaymentDisabled };
}

const MONTH_NAMES = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

/** Calendar label for payment number m, given the first payment month (R8). */
export function paymentDate(startMonth: number, startYear: number, m: number): string {
  const index = startMonth + m - 1;
  return `${MONTH_NAMES[index % 12]} ${startYear + Math.floor(index / 12)}`;
}

export const MONTH_OPTIONS = MONTH_NAMES;
export const FIRST_YEAR = 2026;
export const LAST_YEAR = 2060;

/** The month after the given date, as the default first payment month. */
export function defaultStart(today: Date): { startMonth: number; startYear: number } {
  const next = today.getMonth() + 1;
  return { startMonth: next % 12, startYear: today.getFullYear() + Math.floor(next / 12) };
}
