// Unit tests for input parsing, validation messages and dates. Each test names the acceptance
// criterion (AC) it covers in docs/user-stories.md.
import { describe, expect, it } from 'vitest';
import {
  defaultStart,
  evaluate,
  formatAmountInput,
  MESSAGES,
  paymentDate,
  type FormValues,
} from './calculator.ts';
import { formatCents } from './money.ts';

const form = (over: Partial<FormValues> = {}): FormValues => ({
  amount: '300000',
  apr: '6.5',
  term: '30',
  termUnit: 'years',
  startMonth: 0,
  startYear: 2027,
  prepayAmount: '',
  prepayMonth: '',
  ...over,
});
const payment = (over: Partial<FormValues>) => {
  const { result } = evaluate(form(over));
  return result ? formatCents(result.baseline.monthlyPaymentCents) : undefined;
};

describe('US-1 input formats', () => {
  it('AC-1.2 term in months', () => {
    expect(payment({ amount: '25000', apr: '7', term: '60', termUnit: 'months' })).toBe('$495.03');
  });
  it('AC-1.5 loan amount with $, commas, decimals and spaces', () => {
    for (const amount of ['$300,000', '300,000.00', '300000', '  300000  ', ' $300,000 ']) {
      expect(payment({ amount })).toBe('$1,896.20');
    }
  });
  it('AC-1.6 APR with a trailing %', () => {
    expect(payment({ apr: '6.5%' })).toBe('$1,896.20');
    expect(payment({ apr: ' 6.5 % ' })).toBe('$1,896.20');
  });
  it('AC-1.7 APR with 3 decimals is accepted', () => {
    const { errors, result } = evaluate(form({ apr: '6.125' }));
    expect(errors).toEqual({});
    expect(result).toBeDefined();
  });
  it('AC-1.9 formatAmountInput rewrites parseable amounts with commas', () => {
    expect(formatAmountInput('300000')).toBe('300,000');
    expect(formatAmountInput('$300000')).toBe('300,000');
    expect(formatAmountInput('1234.5')).toBe('1,234.50');
    expect(formatAmountInput('20000.00')).toBe('20,000');
    expect(formatAmountInput('100000001')).toBe('100,000,001'); // out of range still formats
    for (const raw of ['abc', '1.234', '-5000', '', '  ', '12a00', '1e5']) {
      expect(formatAmountInput(raw)).toBe(raw);
    }
  });
  it('AC-1.9 rewriting never changes validity or the result', () => {
    const samples = ['300000', '$300000', '1234.5', '20000.00', '999.99', '100000001', '1000'];
    for (const raw of samples) {
      const before = evaluate(form({ amount: raw }));
      const after = evaluate(form({ amount: formatAmountInput(raw) }));
      expect(after.errors).toEqual(before.errors);
      expect(after.result?.baseline.totalPaidCents).toBe(before.result?.baseline.totalPaidCents);
    }
    for (const raw of ['5000', '1234.5', '0', '300000']) {
      const before = evaluate(form({ prepayAmount: raw, prepayMonth: '12' }));
      const after = evaluate(form({ prepayAmount: formatAmountInput(raw), prepayMonth: '12' }));
      expect(after.errors).toEqual(before.errors);
      expect(after.result?.withPrepayment?.amountCents).toBe(
        before.result?.withPrepayment?.amountCents,
      );
    }
  });
});

describe('US-2 dates', () => {
  it('AC-2.1 / AC-2.2 / AC-2.4 payoff dates from Jan 2027', () => {
    expect(paymentDate(0, 2027, 360)).toBe('Dec 2056');
    expect(paymentDate(0, 2027, 60)).toBe('Dec 2031');
    expect(paymentDate(0, 2027, 1)).toBe('Jan 2027');
  });
  it('AC-2.5 first payment Jun 2030 moves the E1 payoff to May 2060', () => {
    expect(paymentDate(5, 2030, 360)).toBe('May 2060');
    const a = evaluate(form()).result!.baseline;
    const b = evaluate(form({ startMonth: 5, startYear: 2030 })).result!.baseline;
    expect(b).toEqual(a);
  });
  it('AC-2.9 default first payment month is the month after today', () => {
    expect(defaultStart(new Date(2026, 11, 13))).toEqual({ startMonth: 0, startYear: 2027 });
    expect(defaultStart(new Date(2026, 0, 31))).toEqual({ startMonth: 1, startYear: 2026 });
    expect(defaultStart(new Date(2026, 10, 1))).toEqual({ startMonth: 11, startYear: 2026 });
  });
});

describe('US-4 prepayment through evaluate()', () => {
  it('AC-4.9 both prepayment fields empty: no prepayment, no error', () => {
    const { errors, result } = evaluate(form());
    expect(errors).toEqual({});
    expect(result?.withPrepayment).toBeUndefined();
  });
  it('AC-4.10 a 1-month loan disables prepayment', () => {
    const e = evaluate(form({ amount: '1000', apr: '12', term: '1', termUnit: 'months' }));
    expect(e.prepaymentDisabled).toBe(true);
    const withText = evaluate(
      form({ amount: '1000', apr: '12', term: '1', termUnit: 'months', prepayAmount: '5' }),
    );
    expect(withText.errors).toEqual({});
    expect(withText.result?.withPrepayment).toBeUndefined();
    expect(MESSAGES.M20).toBe("Prepayment isn't available for a 1-month loan.");
  });
  it('AC-4.1 valid prepayment produces a with-prepayment schedule', () => {
    const { result } = evaluate(form({ prepayAmount: '20,000', prepayMonth: '12' }));
    expect(result?.withPrepayment?.schedule.rows).toHaveLength(302);
  });
});

describe('US-5 validation messages', () => {
  const err = (over: Partial<FormValues>) => evaluate(form(over)).errors;

  it('AC-5.1 loan amount', () => {
    const cases: [string, string][] = [
      ['', MESSAGES.M1],
      ['abc', MESSAGES.M2],
      ['12a00', MESSAGES.M2],
      ['1e5', MESSAGES.M2],
      ['1000.555', MESSAGES.M3],
      ['999.99', MESSAGES.M4],
      ['-5000', MESSAGES.M4],
      ['100000001', MESSAGES.M4],
    ];
    for (const [amount, message] of cases) expect(err({ amount }).amount).toBe(message);
    expect(err({ amount: '1000' }).amount).toBeUndefined();
    expect(err({ amount: '100000000' }).amount).toBeUndefined();
  });
  it('AC-5.2 interest rate', () => {
    const cases: [string, string][] = [
      ['', MESSAGES.M5],
      ['six', MESSAGES.M6],
      ['6.1255', MESSAGES.M7],
      ['36.001', MESSAGES.M8],
      ['-1', MESSAGES.M8],
    ];
    for (const [apr, message] of cases) expect(err({ apr }).apr).toBe(message);
    expect(err({ apr: '0' }).apr).toBeUndefined();
    expect(err({ apr: '36' }).apr).toBeUndefined();
  });
  it('AC-5.3 loan term', () => {
    const cases: [string, 'years' | 'months', string][] = [
      ['', 'years', MESSAGES.M9],
      ['2.5', 'years', MESSAGES.M10],
      ['0', 'years', MESSAGES.M11],
      ['31', 'years', MESSAGES.M11],
      ['0', 'months', MESSAGES.M12],
      ['361', 'months', MESSAGES.M12],
    ];
    for (const [term, termUnit, message] of cases) {
      expect(err({ term, termUnit }).term).toBe(message);
    }
  });
  it('AC-5.4 prepayment (with E1)', () => {
    const m18 = 'Prepayment month must be a whole number from 1 to 359.';
    const cases: [string, string, string | undefined, string | undefined][] = [
      ['5000', '', undefined, MESSAGES.M13],
      ['', '12', MESSAGES.M14, undefined],
      ['abc', '12', MESSAGES.M15, undefined],
      ['100.555', '12', MESSAGES.M16, undefined],
      ['0', '12', MESSAGES.M17, undefined],
      ['5000', '0', undefined, m18],
      ['5000', '360', undefined, m18],
      ['300000', '12', 'The most you can prepay in month 12 is $296,646.88.', undefined],
    ];
    for (const [prepayAmount, prepayMonth, onAmount, onMonth] of cases) {
      const e = err({ prepayAmount, prepayMonth });
      expect(e.prepayAmount, `${prepayAmount}/${prepayMonth}`).toBe(onAmount);
      expect(e.prepayMonth, `${prepayAmount}/${prepayMonth}`).toBe(onMonth);
    }
  });
  it('AC-5.5 any invalid loan input gives no result', () => {
    expect(evaluate(form({ amount: '' })).result).toBeUndefined();
    expect(evaluate(form({ apr: 'x' })).result).toBeUndefined();
    expect(evaluate(form({ term: '31' })).result).toBeUndefined();
  });
  it('AC-5.6 invalid or half-entered prepayment falls back to the baseline only', () => {
    for (const [prepayAmount, prepayMonth] of [
      ['5000', ''],
      ['', '12'],
      ['abc', '12'],
      ['300000', '12'],
    ]) {
      const { result } = evaluate(form({ prepayAmount, prepayMonth }));
      expect(result).toBeDefined();
      expect(result?.withPrepayment).toBeUndefined();
    }
  });
  it('AC-5.7 no NaN / Infinity / undefined text for odd inputs', () => {
    const odd = [
      'NaN',
      'Infinity',
      '1e400',
      '9'.repeat(30),
      '-0',
      '.5',
      '0x10',
      ' ',
      '$',
      '%',
      ',',
    ];
    for (const v of odd) {
      const e = evaluate(form({ amount: v, apr: v, term: v, prepayAmount: v, prepayMonth: v }));
      const text = JSON.stringify(e.errors);
      expect(text).not.toMatch(/NaN|Infinity|undefined/);
    }
    // Largest valid loan: figures stay safe integers.
    const { result } = evaluate(
      form({ amount: '100,000,000', apr: '36', term: '360', termUnit: 'months' }),
    );
    expect(Number.isSafeInteger(result!.baseline.totalPaidCents)).toBe(true);
  });
});

describe('US-6 changes', () => {
  it('AC-6.1 term 15 years gives 180 payments', () => {
    expect(evaluate(form({ term: '15' })).result?.baseline.rows).toHaveLength(180);
  });
  it('AC-6.4 prepayment month 200 becomes invalid on a 10-year term (M18 with 119)', () => {
    const { errors, result } = evaluate(
      form({ term: '10', prepayAmount: '5000', prepayMonth: '200' }),
    );
    expect(errors.prepayMonth).toBe('Prepayment month must be a whole number from 1 to 119.');
    expect(result?.withPrepayment).toBeUndefined();
    expect(result?.baseline.rows).toHaveLength(120);
  });
  it('AC-6.5 M19 when the loan shrinks below the prepayment', () => {
    const { errors, result } = evaluate(
      form({
        amount: '5000',
        apr: '7',
        term: '60',
        termUnit: 'months',
        prepayAmount: '5000',
        prepayMonth: '12',
      }),
    );
    expect(errors.prepayAmount).toBe('The most you can prepay in month 12 is $4,134.46.');
    expect(result?.withPrepayment).toBeUndefined();
  });
  it('AC-6.6 30 with the Months unit is a 30-payment loan', () => {
    expect(evaluate(form({ termUnit: 'months' })).result?.baseline.rows).toHaveLength(30);
  });
});
