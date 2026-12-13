import { Calculator, CalendarSync, Info } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HeaderIllustration } from '@/components/HeaderIllustration';
import { cn } from '@/lib/utils';
import { RoleSwitch } from '@/components/RoleSwitch';
import { ScheduleSection, type ScheduleSnapshot } from '@/components/ScheduleSection';
import { SummaryBar } from '@/components/SummaryBar';
import { TextField } from '@/components/TextField';
import { ThemeMenu } from '@/components/ThemeMenu';
import { Section } from '@/components/Section';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  defaultStart,
  evaluate,
  FIRST_YEAR,
  formatAmountInput,
  LAST_YEAR,
  MESSAGES,
  MONTH_OPTIONS,
  paymentDate,
  type Field,
  type FormValues,
  type Result,
} from '@/lib/calculator';
import { formatCents } from '@/lib/money';
import { parseRole, ROLE_STORAGE_KEY, type Role } from '@/lib/role';

/** Copy that changes with the role: the same calculator, worded for each person's job. */
const COPY: Record<
  Role,
  { lede: string; loanInfo: string; prepayInfo: string; disclaimer: string }
> = {
  borrower: {
    lede: 'See what a loan really costs, each month and in total, and how much one extra payment could save you.',
    loanInfo:
      "The amount you borrow, the yearly interest rate (APR) and how long you'll pay. Interest is charged monthly at APR ÷ 12.",
    prepayInfo:
      'Got a bonus or a tax refund? Add it on top of one regular payment. Your monthly payment stays the same and the loan ends sooner.',
    disclaimer:
      'An estimate, not a quote. It leaves out taxes, insurance, PMI, fees and points, and charges interest monthly at APR ÷ 12.',
  },
  officer: {
    lede: 'Quote the monthly payment, totals and payoff date to the cent, and answer what-if questions about a lump-sum prepayment.',
    loanInfo:
      'Fixed-rate, monthly compounding at APR ÷ 12. APR accepts up to 3 decimals, so rates quoted in eighths (6.125%) work.',
    prepayInfo:
      "Applied after the chosen month's regular payment. The payment stays the same and the term shortens. The most you can prepay is that month's remaining balance.",
    disclaimer:
      'Every amount is rounded half-up to the cent each month; the final payment absorbs the remaining cents so the balance ends at exactly $0.00. Excludes taxes, insurance, PMI, fees and points.',
  },
};

function readRole(): Role {
  try {
    return parseRole(localStorage.getItem(ROLE_STORAGE_KEY));
  } catch {
    return 'borrower';
  }
}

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
  const [role, setRoleState] = useState<Role>(readRole);
  const copy = COPY[role];
  const setRole = (next: Role) => {
    setRoleState(next);
    try {
      localStorage.setItem(ROLE_STORAGE_KEY, next);
    } catch {
      // Not saved; the role still applies for this visit.
    }
  };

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

  // The due-date hint is shown only for payment numbers that can exist: 1 to (n − 1), or up to
  // 359 while the loan itself is not valid yet. Anything else gets the plain explanation.
  const prepayMonthNumber = Number(values.prepayMonth.trim());
  const lastPrepayMonth = result ? result.baseline.rows.length - 1 : 359;
  const prepayHint =
    Number.isInteger(prepayMonthNumber) &&
    prepayMonthNumber >= 1 &&
    prepayMonthNumber <= lastPrepayMonth
      ? `Payment ${prepayMonthNumber} is due ${paymentDate(values.startMonth, values.startYear, prepayMonthNumber)}.`
      : 'Payment 1 is your first payment month.';

  const otherUnit = values.termUnit === 'years' ? 'months' : 'years';
  const unitLabel = values.termUnit === 'years' ? 'Years' : 'Months';

  return (
    <TooltipProvider>
      <div className="min-h-dvh pb-48">
        <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-border bg-background/90 px-4 backdrop-blur-md">
          <Calculator className="size-4 text-subtle-foreground" aria-hidden="true" />
          <span className="hidden text-body font-medium min-[400px]:inline">Loan calculator</span>
          <div className="ml-auto flex items-center gap-1.5">
            <RoleSwitch role={role} onChange={setRole} />
            <ThemeMenu />
          </div>
        </header>

        <main className="grid gap-12 px-4 pt-10 sm:pt-14">
          <div className="mx-auto grid w-full max-w-[768px] gap-12">
            {/* Header panel: text and illustration share one frame, both vertically centred, so
                neither floats. */}
            <div className="relative grid items-center overflow-hidden rounded-xl border border-border bg-surface-subtle sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="relative min-w-0 px-5 py-6 sm:py-8 sm:pr-2 sm:pl-8">
                <h1 className="text-title font-semibold tracking-tight text-balance">
                  Loan Payment &amp; Prepayment Calculator
                </h1>
                <p
                  key={role}
                  className="mt-1.5 max-w-md text-body text-muted-foreground text-pretty motion-safe:animate-in motion-safe:fade-in"
                >
                  {copy.lede}
                </p>
              </div>
              <HeaderIllustration className="relative mr-8 hidden size-24 shrink-0 sm:block" />
            </div>

            <form noValidate onSubmit={(e) => e.preventDefault()} className="grid gap-12">
              <fieldset>
                <legend className="sr-only">Your loan</legend>
                <Section id="loan-title" title="Your loan" info={copy.loanInfo}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField
                      id="amount"
                      label="Loan amount"
                      prefix="$"
                      placeholder="300,000"
                      value={values.amount}
                      onChange={(v) => set('amount', v)}
                      onBlur={() => {
                        set('amount', formatAmountInput(values.amount));
                        touch('amount');
                      }}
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
                          {/* Both labels share one grid cell, so the button is always as wide
                              as "Months" and does not jump when the unit changes. */}
                          <span className="grid text-left">
                            {(['Years', 'Months'] as const).map((label) => (
                              <span
                                key={label}
                                aria-hidden={label !== unitLabel}
                                className={cn(
                                  '[grid-area:1/1]',
                                  label === unitLabel
                                    ? 'motion-safe:animate-in motion-safe:fade-in'
                                    : 'invisible',
                                )}
                              >
                                {label}
                              </span>
                            ))}
                          </span>
                          <CalendarSync className="size-3.5" aria-hidden="true" />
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
                  info={copy.prepayInfo}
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
                      onBlur={() => {
                        set('prepayAmount', formatAmountInput(values.prepayAmount));
                        touch('prepayAmount');
                      }}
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

          {/* The schedule gets a wider column than the form so all seven columns fit. The
              disclaimer sits right under it, as a footnote to the figures. */}
          <div className="mx-auto grid w-full max-w-[1120px] gap-4">
            <ScheduleSection
              snapshot={snapshot}
              stale={stale}
              canBuild={result !== undefined}
              onBuild={buildSchedule}
              expandAllByDefault={role === 'officer'}
            />
            <p className="flex gap-2 text-label text-subtle-foreground">
              <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              {copy.disclaimer}
            </p>
          </div>
        </main>

        <SummaryBar
          role={role}
          result={result}
          startMonth={values.startMonth}
          startYear={values.startYear}
        />

        <div className="sr-only" aria-live="polite">
          {liveText}
        </div>
      </div>
    </TooltipProvider>
  );
}
