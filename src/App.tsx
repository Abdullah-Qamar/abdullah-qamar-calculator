import { useEffect, useMemo, useState } from 'react';
import { ScheduleTable } from './components/ScheduleTable.tsx';
import { Summary } from './components/Summary.tsx';
import { TextField } from './components/TextField.tsx';
import {
  defaultStart,
  evaluate,
  FIRST_YEAR,
  LAST_YEAR,
  MESSAGES,
  MONTH_OPTIONS,
  paymentDate,
  type Field,
  type FormValues,
  type Result,
  type TermUnit,
} from './lib/calculator.ts';
import { formatCents } from './lib/money.ts';
import './App.css';

const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);

function initialValues(): FormValues {
  return {
    amount: '',
    apr: '',
    term: '',
    termUnit: 'years',
    ...defaultStart(new Date()),
    prepayAmount: '',
    prepayMonth: '',
  };
}

/** One sentence for screen readers, announced after typing pauses (AC-7.3). */
function announcement(result: Result | undefined, values: FormValues): string {
  if (!result) return '';
  const s = result.withPrepayment?.schedule ?? result.baseline;
  const payoff = paymentDate(values.startMonth, values.startYear, s.rows.length);
  const base = `Monthly payment ${formatCents(s.monthlyPaymentCents)}. Total interest ${formatCents(s.totalInterestCents)}. Payoff ${payoff}.`;
  if (!result.withPrepayment) return base;
  const saved = result.baseline.totalInterestCents - s.totalInterestCents;
  const months = result.baseline.rows.length - s.rows.length;
  return `${base} Prepayment saves ${formatCents(saved)} and ${months} months.`;
}

export default function App() {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [liveText, setLiveText] = useState('');

  const { errors, result, prepaymentDisabled } = useMemo(() => evaluate(values), [values]);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));
  const touch = (field: Field) => setTouched((t) => ({ ...t, [field]: true }));
  const shownError = (field: Field) => (touched[field] ? errors[field] : undefined);

  const summaryText = announcement(result, values);
  useEffect(() => {
    const timer = setTimeout(() => setLiveText(summaryText), 700);
    return () => clearTimeout(timer);
  }, [summaryText]);

  return (
    <div className="page">
      <header className="page__header">
        <h1>Loan Payment &amp; Prepayment Calculator</h1>
        <p className="lede">
          Monthly payment, total cost and a full schedule for a fixed-rate loan in US dollars, plus
          what one extra lump-sum payment would save.
        </p>
      </header>

      <main className="layout">
        <form className="panel inputs" noValidate onSubmit={(e) => e.preventDefault()}>
          <fieldset>
            <legend>Your loan</legend>
            <TextField
              id="amount"
              label="Loan amount"
              prefix="$"
              placeholder="300,000"
              value={values.amount}
              onChange={(v) => set('amount', v)}
              onBlur={() => touch('amount')}
              error={shownError('amount')}
            />
            <TextField
              id="apr"
              label="Interest rate (APR)"
              suffix="%"
              placeholder="6.5"
              value={values.apr}
              onChange={(v) => set('apr', v)}
              onBlur={() => touch('apr')}
              error={shownError('apr')}
            />
            <TextField
              id="term"
              label="Loan term"
              placeholder="30"
              inputMode="numeric"
              value={values.term}
              onChange={(v) => set('term', v)}
              onBlur={() => touch('term')}
              error={shownError('term')}
              addon={
                <select
                  aria-label="Term unit"
                  value={values.termUnit}
                  onChange={(e) => set('termUnit', e.target.value as TermUnit)}
                >
                  <option value="years">Years</option>
                  <option value="months">Months</option>
                </select>
              }
            />
            <div className="field">
              <label htmlFor="start-month">First payment month</label>
              <div className="field__row">
                <select
                  id="start-month"
                  value={values.startMonth}
                  onChange={(e) => set('startMonth', Number(e.target.value))}
                >
                  {MONTH_OPTIONS.map((name, i) => (
                    <option key={name} value={i}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="First payment year"
                  value={values.startYear}
                  onChange={(e) => set('startYear', Number(e.target.value))}
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          <fieldset disabled={prepaymentDisabled}>
            <legend>
              One-time prepayment <span className="optional">(optional)</span>
            </legend>
            <p className="fieldset__note">
              Paid on top of the regular payment. Your monthly payment stays the same and the loan
              ends sooner.
            </p>
            {prepaymentDisabled && <p className="notice">{MESSAGES.M20}</p>}
            <TextField
              id="prepay-amount"
              label="Prepayment amount"
              prefix="$"
              placeholder="20,000"
              value={values.prepayAmount}
              onChange={(v) => set('prepayAmount', v)}
              onBlur={() => touch('prepayAmount')}
              error={prepaymentDisabled ? undefined : shownError('prepayAmount')}
              disabled={prepaymentDisabled}
            />
            <TextField
              id="prepay-month"
              label="Paid with payment number"
              placeholder="12"
              inputMode="numeric"
              hint="Payment 1 is your first payment month."
              value={values.prepayMonth}
              onChange={(v) => set('prepayMonth', v)}
              onBlur={() => touch('prepayMonth')}
              error={prepaymentDisabled ? undefined : shownError('prepayMonth')}
              disabled={prepaymentDisabled}
            />
          </fieldset>
        </form>

        <div className="panel results">
          {result ? (
            <Summary result={result} startMonth={values.startMonth} startYear={values.startYear} />
          ) : (
            <p className="empty">{MESSAGES.M0}</p>
          )}
          <p className="disclaimer">
            An estimate, not a quote. It leaves out taxes, insurance, PMI, fees and points, and
            charges interest monthly at APR ÷ 12.
          </p>
        </div>

        {result && (
          <div className="panel full">
            <ScheduleTable
              schedule={result.withPrepayment?.schedule ?? result.baseline}
              startMonth={values.startMonth}
              startYear={values.startYear}
              prepayment={result.withPrepayment}
            />
          </div>
        )}
      </main>

      <div className="visually-hidden" aria-live="polite">
        {liveText}
      </div>
    </div>
  );
}
