import { CalendarClock, Landmark } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ScheduleSection, type ScheduleSnapshot } from '@/components/ScheduleSection';
import { SummaryBar } from '@/components/SummaryBar';
import { TextField } from '@/components/TextField';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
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
} from '@/lib/calculator';
import { formatCents } from '@/lib/money';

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

/** Identifies the figures a result produces, to tell when a shown schedule is out of date. */
function resultKey(result: Result | undefined, values: FormValues): string | undefined {
  if (!result) return undefined;
  const p = result.withPrepayment;
  return JSON.stringify([
    result.loan,
    p ? [p.month, p.amountCents] : null,
    values.startMonth,
    values.startYear,
  ]);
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
  const [snapshot, setSnapshot] = useState<(ScheduleSnapshot & { key: string }) | undefined>();
  const [liveText, setLiveText] = useState('');

  const { errors, result, prepaymentDisabled } = useMemo(() => evaluate(values), [values]);
  const key = resultKey(result, values);
  const stale = snapshot !== undefined && snapshot.key !== key;

  const set = <K extends keyof FormValues>(name: K, value: FormValues[K]) =>
    setValues((v) => ({ ...v, [name]: value }));
  const touch = (field: Field) => setTouched((t) => ({ ...t, [field]: true }));
  const shownError = (field: Field) => (touched[field] ? errors[field] : undefined);

  const buildSchedule = () => {
    if (!result || !key) return;
    setSnapshot({ result, startMonth: values.startMonth, startYear: values.startYear, key });
  };

  const summaryText = announcement(result, values);
  useEffect(() => {
    const timer = setTimeout(() => setLiveText(summaryText), 700);
    return () => clearTimeout(timer);
  }, [summaryText]);

  const prepayMonthNumber = Number(values.prepayMonth.trim());
  const prepayHint =
    result?.withPrepayment || (Number.isInteger(prepayMonthNumber) && prepayMonthNumber >= 1)
      ? `Payment ${prepayMonthNumber} is due ${paymentDate(values.startMonth, values.startYear, prepayMonthNumber)}.`
      : 'Payment 1 is your first payment month.';

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 pb-48 sm:px-6 sm:pt-12">
      <header className="mb-8">
        <div className="mb-3 flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[0_6px_16px_-6px_var(--primary)]">
            <Landmark className="size-5" aria-hidden="true" />
          </span>
          <Badge variant="outline">USD · fixed rate</Badge>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Loan Payment &amp; Prepayment Calculator
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground text-pretty">
          See the monthly payment and true cost of a fixed-rate loan, and what one extra lump-sum
          payment would save.
        </p>
      </header>

      <main className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <Card>
          <form noValidate onSubmit={(e) => e.preventDefault()}>
            <fieldset className="p-5 sm:p-6">
              <legend className="sr-only">Your loan</legend>
              <h2 className="mb-5 text-lg font-semibold tracking-tight" aria-hidden="true">
                Your loan
              </h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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
                    <NativeSelect
                      aria-label="Term unit"
                      className="w-28 shrink-0"
                      value={values.termUnit}
                      onChange={(e) => set('termUnit', e.target.value as TermUnit)}
                    >
                      <option value="years">Years</option>
                      <option value="months">Months</option>
                    </NativeSelect>
                  }
                />
                <div className="grid content-start gap-2">
                  <Label htmlFor="start-month">First payment month</Label>
                  <div className="flex gap-2">
                    <NativeSelect
                      id="start-month"
                      className="flex-1"
                      value={values.startMonth}
                      onChange={(e) => set('startMonth', Number(e.target.value))}
                    >
                      {MONTH_OPTIONS.map((name, i) => (
                        <option key={name} value={i}>
                          {name}
                        </option>
                      ))}
                    </NativeSelect>
                    <NativeSelect
                      aria-label="First payment year"
                      className="flex-1"
                      value={values.startYear}
                      onChange={(e) => set('startYear', Number(e.target.value))}
                    >
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </NativeSelect>
                  </div>
                </div>
              </div>
            </fieldset>

            <fieldset
              disabled={prepaymentDisabled}
              className="rounded-b-2xl border-t border-dashed border-border bg-muted/40 p-5 sm:p-6"
            >
              <legend className="sr-only">One-time prepayment (optional)</legend>
              <div
                className="mb-5 flex flex-wrap items-baseline justify-between gap-2"
                aria-hidden="true"
              >
                <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                  <CalendarClock className="size-5 text-primary" />
                  One-time prepayment
                  <span className="text-sm font-normal text-muted-foreground">(optional)</span>
                </h2>
              </div>
              <p className="-mt-3 mb-5 text-sm text-muted-foreground">
                Paid on top of the regular payment. Your monthly payment stays the same and the loan
                ends sooner.
              </p>
              {prepaymentDisabled && (
                <p className="mb-5 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
                  {MESSAGES.M20}
                </p>
              )}
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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
                  hint={prepayHint}
                  value={values.prepayMonth}
                  onChange={(v) => set('prepayMonth', v)}
                  onBlur={() => touch('prepayMonth')}
                  error={prepaymentDisabled ? undefined : shownError('prepayMonth')}
                  disabled={prepaymentDisabled}
                />
              </div>
            </fieldset>
          </form>
        </Card>

        <ScheduleSection
          snapshot={snapshot}
          stale={stale}
          canBuild={result !== undefined}
          onBuild={buildSchedule}
        />

        <p className="text-sm text-muted-foreground">
          An estimate, not a quote. It leaves out taxes, insurance, PMI, fees and points, and
          charges interest monthly at APR ÷ 12.
        </p>
      </main>

      <SummaryBar result={result} startMonth={values.startMonth} startYear={values.startYear} />

      <div className="sr-only" aria-live="polite">
        {liveText}
      </div>
    </div>
  );
}
