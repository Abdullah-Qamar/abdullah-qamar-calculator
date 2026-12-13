import { ChevronUp, TrendingDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Schedule } from '@/lib/amortization';
import { MESSAGES, paymentDate, type Result } from '@/lib/calculator';
import { formatCents } from '@/lib/money';
import type { Role } from '@/lib/role';
import { cn } from '@/lib/utils';

interface Props {
  role: Role;
  result?: Result;
  startMonth: number;
  startYear: number;
}

/**
 * A figure whose value fades in when it changes, so live updates are noticeable but calm.
 * Callers reserve a min width in `ch` (digits are tabular, so width depends only on the number
 * of characters), so the figures and dividers don't shift as values change.
 */
function Figure({
  label,
  value,
  className,
  valueClassName,
  animKey,
}: {
  label: string;
  value: ReactNode;
  /** Changes whenever the value changes, to replay the fade. Defaults to the value as text. */
  animKey?: string;
  className?: string;
  valueClassName?: string;
}) {
  return (
    <div className={cn('grid min-w-0 gap-1', className)}>
      <dt className="text-label font-medium whitespace-nowrap text-summary-muted">{label}</dt>
      <dd
        key={animKey ?? String(value)}
        className={cn(
          'truncate text-section font-semibold tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300',
          valueClassName,
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/** A row of the details table. */
const ROW = '[&>*]:border-t [&>*]:border-summary-border [&>*]:py-2 [&>td]:pl-4 [&>td]:text-right';
/** Vertical rule between figures in the bar, on screens 640 px and wider. */
const DIVIDER = 'sm:border-l sm:border-summary-border sm:pl-4';

function figures(s: Schedule, startMonth: number, startYear: number) {
  return [
    ['Monthly payment', formatCents(s.monthlyPaymentCents)],
    ['Final payment', formatCents(s.finalPaymentCents)],
    ['Total interest', formatCents(s.totalInterestCents)],
    ['Total paid', formatCents(s.totalPaidCents)],
    ['Number of payments', String(s.rows.length)],
    ['Payoff date', paymentDate(startMonth, startYear, s.rows.length)],
  ] as const;
}

/**
 * The summary, floating at the bottom of the screen so it stays visible while editing.
 * It uses the inverted "summary" surface: near-black in light mode, a lighter grey in dark mode.
 */
export function SummaryBar({ role, result, startMonth, startYear }: Props) {
  const [expanded, setExpanded] = useState(false);

  const shell = (children: ReactNode) => (
    <section aria-label="Loan summary" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:pb-5">
      <div className="mx-auto max-w-[960px] rounded-xl border border-summary-border bg-summary text-summary-foreground shadow-float">
        {children}
      </div>
    </section>
  );

  if (!result) {
    return shell(<p className="px-5 py-4 text-body text-summary-muted">{MESSAGES.M0}</p>);
  }

  const base = result.baseline;
  const prepay = result.withPrepayment;
  const current = prepay?.schedule ?? base;
  const payoff = paymentDate(startMonth, startYear, current.rows.length);
  const interestSaved = prepay ? base.totalInterestCents - prepay.schedule.totalInterestCents : 0;
  const monthsSaved = prepay ? base.rows.length - prepay.schedule.rows.length : 0;
  const without = figures(base, startMonth, startYear);
  const withPrepay = prepay ? figures(prepay.schedule, startMonth, startYear) : undefined;

  return shell(
    <>
      {expanded && (
        <div
          id="summary-details"
          className="max-h-[55vh] overflow-auto border-b border-summary-border px-5 pt-4 pb-3 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
        >
          <table className="w-full text-body tabular-nums sm:table-fixed">
            <colgroup>
              <col />
              <col className="sm:w-44" />
              {withPrepay && <col className="sm:w-44" />}
            </colgroup>
            <caption className="pb-2 text-left text-section font-semibold">Loan summary</caption>
            {withPrepay && (
              <thead>
                <tr className="text-label text-summary-muted [&>th]:pb-1.5 [&>th]:text-right [&>th]:font-medium">
                  <td />
                  <th scope="col">Without prepayment</th>
                  <th scope="col">With prepayment</th>
                </tr>
              </thead>
            )}
            <tbody>
              {without.map(([label, value], i) => (
                <tr key={label} className={ROW}>
                  <th scope="row" className="text-left font-normal text-summary-muted">
                    {label}
                  </th>
                  <td>{value}</td>
                  {withPrepay && <td className="font-medium">{withPrepay[i][1]}</td>}
                </tr>
              ))}
              {prepay && (
                <>
                  <tr className={cn(ROW, 'font-semibold text-summary-success')}>
                    <th scope="row" className="text-left">
                      Interest saved
                    </th>
                    <td colSpan={2}>{formatCents(interestSaved)}</td>
                  </tr>
                  <tr className={cn(ROW, 'font-semibold text-summary-success')}>
                    <th scope="row" className="text-left">
                      Months saved
                    </th>
                    <td colSpan={2}>{monthsSaved}</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="relative flex items-start gap-4 px-4 py-3.5 sm:items-center sm:gap-8 sm:px-6 sm:py-5">
        <dl className="grid min-w-0 flex-1 grid-cols-2 items-start gap-x-4 gap-y-2 sm:flex sm:items-end sm:gap-x-4">
          <Figure
            label="Monthly payment"
            value={formatCents(current.monthlyPaymentCents)}
            valueClassName="text-figure tracking-tight sm:min-w-[10ch]"
            className="col-span-2 shrink-0 pr-1 sm:col-span-1"
          />
          {role === 'officer' ? (
            <>
              <Figure
                label="Final payment"
                value={formatCents(current.finalPaymentCents)}
                valueClassName="sm:min-w-[10ch]"
                className={cn('hidden sm:grid', DIVIDER)}
              />
              <Figure
                label="Total interest"
                animKey={`${current.totalInterestCents}-${interestSaved}`}
                className={DIVIDER}
                valueClassName="overflow-visible sm:min-w-[13ch]"
                value={
                  <>
                    {formatCents(current.totalInterestCents)}
                    {prepay && (
                      <span className="block text-label font-medium text-summary-success">
                        −{formatCents(interestSaved)} saved
                      </span>
                    )}
                  </>
                }
              />
              <Figure
                label="Total paid"
                value={formatCents(current.totalPaidCents)}
                valueClassName="sm:min-w-[13ch]"
                className={cn('hidden sm:grid', DIVIDER)}
              />
              <Figure
                label="Payoff"
                value={payoff}
                className={DIVIDER}
                valueClassName="sm:min-w-[8ch]"
              />
            </>
          ) : (
            <>
              <Figure
                label="Total interest"
                value={formatCents(current.totalInterestCents)}
                valueClassName="sm:min-w-[13ch]"
                className={cn('hidden sm:grid', DIVIDER)}
              />
              <Figure
                label="Payoff"
                value={payoff}
                className={DIVIDER}
                valueClassName="sm:min-w-[8ch]"
              />
              {prepay && (
                <Figure
                  label="You save"
                  animKey={`${interestSaved}-${monthsSaved}`}
                  className={DIVIDER}
                  valueClassName="flex flex-wrap items-center gap-x-1.5 overflow-visible whitespace-normal text-summary-success"
                  value={
                    <>
                      <TrendingDown
                        className="hidden size-4 shrink-0 sm:block"
                        aria-hidden="true"
                      />
                      <span className="sm:min-w-[11ch]">{formatCents(interestSaved)}</span>
                      <span className="basis-full text-body font-medium text-summary-muted sm:min-w-[14ch] sm:basis-auto">
                        <span className="hidden sm:inline">· </span>
                        {monthsSaved} mo sooner
                      </span>
                    </>
                  }
                />
              )}
            </>
          )}
        </dl>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="summary-details"
          onClick={() => setExpanded((e) => !e)}
          className="absolute top-3.5 right-4 inline-flex h-9 w-[8.75rem] shrink-0 whitespace-nowrap items-center justify-center sm:static gap-1.5 rounded-md border border-summary-border px-3 text-body font-medium transition-colors outline-none hover:bg-summary-hover focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:h-8"
        >
          <ChevronUp
            aria-hidden="true"
            className={cn(
              'size-4 transition-transform motion-reduce:transition-none',
              expanded && 'rotate-180',
            )}
          />
          {expanded ? 'Hide details' : 'Details'}
        </button>
      </div>
    </>,
  );
}
