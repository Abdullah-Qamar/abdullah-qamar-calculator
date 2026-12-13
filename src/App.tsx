import { Calculator, CalendarSync, Info } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HeaderIllustration } from '@/components/HeaderIllustration';
import { ScheduleSection, type ScheduleSnapshot } from '@/components/ScheduleSection';
import { SummaryBar } from '@/components/SummaryBar';
import { TextField } from '@/components/TextField';
import { Section } from '@/components/Section';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { TooltipProvider } from '@/components/ui/tooltip';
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

  const otherUnit = values.termUnit === 'years' ? 'months' : 'years';
  const unitLabel = values.termUnit === 'years' ? 'Years' : 'Months';

  return (
    <TooltipProvider>
      <div className="min-h-dvh pb-48">
        <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-border bg-background/90 px-4 backdrop-blur-md">
          <Calculator className="size-4 text-subtle-foreground" aria-hidden="true" />
          <span className="text-body font-medium">Loan calculator</span>
          <span className="ml-auto text-label text-subtle-foreground">USD · fixed rate</span>
        </header>

        <main className="grid gap-12 px-4 pt-10 sm:pt-14">
          <div className="mx-auto grid w-full max-w-[768px] gap-12">
            <div className="flex items-center justify-between gap-8">
              <div className="min-w-0">
                <h1 className="text-title font-semibold tracking-tight text-balance">
                  Loan Payment &amp; Prepayment Calculator
                </h1>
                <p className="mt-1 max-w-md text-body text-muted-foreground text-pretty">
                  See the monthly payment and true cost of a fixed-rate loan, and what one extra
                  lump-sum payment would save.
                </p>
              </div>
              <HeaderIllustration className="hidden w-56 shrink-0 sm:block" />
            </div>

            <form noValidate onSubmit={(e) => e.preventDefault()} className="grid gap-12">
              <fieldset>
                <legend className="sr-only">Your loan</legend>
                <Section
                  id="loan-title"
                  title="Your loan"
                  info="The amount you borrow, the yearly interest rate (APR) and how long you'll pay. Interest is charged monthly at APR ÷ 12."
                >
                  <div className="grid gap-4 sm:grid-cols-2">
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
                      srLabelSuffix={` in ${values.termUnit}`}
                      placeholder="30"
                      inputMode="numeric"
                      value={values.term}
                      onChange={(v) => set('term', v)}
                      onBlur={() => touch('term')}
                      error={shownError('term')}
                      trailing={
                        <button
                          type="button"
                          onClick={() => set('termUnit', otherUnit)}
                          aria-label={`${unitLabel}, switch to ${otherUnit}`}
                          title={`Switch to ${otherUnit}`}
                          className="mr-1 inline-flex h-6 shrink-0 items-center gap-1.5 rounded-sm bg-muted px-2 text-label font-medium text-muted-foreground transition-colors outline-none hover:bg-active hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/35 active:scale-[0.97] motion-reduce:active:scale-100"
                        >
                          <CalendarSync className="size-3.5" aria-hidden="true" />
                          <span
                            key={unitLabel}
                            className="motion-safe:animate-in motion-safe:fade-in"
                          >
                            {unitLabel}
                          </span>
                        </button>
                      }
                    />
                    <div className="grid content-start gap-1.5">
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
                </Section>
              </fieldset>

              <fieldset disabled={prepaymentDisabled}>
                <legend className="sr-only">One-time prepayment (optional)</legend>
                <Section
                  id="prepay-title"
                  title="One-time prepayment"
                  titleNote="(optional)"
                  info="Paid on top of the regular payment in the month you choose. Your monthly payment stays the same and the loan ends sooner."
                >
                  {prepaymentDisabled && (
                    <p className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2.5 text-body">
                      <Info className="size-4 shrink-0 text-subtle-foreground" aria-hidden="true" />
                      {MESSAGES.M20}
                    </p>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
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
                </Section>
              </fieldset>
            </form>
          </div>

          {/* The schedule gets a wider column than the form so all seven columns fit. */}
          <div className="mx-auto w-full max-w-[1120px]">
            <ScheduleSection
              snapshot={snapshot}
              stale={stale}
              canBuild={result !== undefined}
              onBuild={buildSchedule}
            />
          </div>

          <p className="mx-auto flex w-full max-w-[768px] gap-2 rounded-lg border border-border bg-muted px-3 py-2.5 text-body text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            An estimate, not a quote. It leaves out taxes, insurance, PMI, fees and points, and
            charges interest monthly at APR ÷ 12.
          </p>
        </main>

        <SummaryBar result={result} startMonth={values.startMonth} startYear={values.startYear} />

        <div className="sr-only" aria-live="polite">
          {liveText}
        </div>
      </div>
    </TooltipProvider>
  );
}
