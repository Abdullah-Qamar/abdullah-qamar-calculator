import { ChevronUp, Sparkles } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { Schedule } from '@/lib/amortization';
import { MESSAGES, paymentDate, type Result } from '@/lib/calculator';
import { formatCents } from '@/lib/money';
import { cn } from '@/lib/utils';

interface Props {
  result?: Result;
  startMonth: number;
  startYear: number;
}

/** A figure whose value fades in when it changes, so live updates are noticeable but calm. */
function Figure({
  label,
  value,
  className,
  valueClassName,
}: {
  label: string;
  value: string;
  className?: string;
  valueClassName?: string;
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd
        key={value}
        className={cn(
          'truncate font-semibold tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300',
          valueClassName,
        )}
      >
        {value}
      </dd>
    </div>
  );
}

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

export function SummaryBar({ result, startMonth, startYear }: Props) {
  const [expanded, setExpanded] = useState(false);

  const shell = (children: ReactNode) => (
    <section
      aria-label="Loan summary"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-4 sm:pb-4"
    >
      <div className="mx-auto max-w-5xl rounded-2xl border border-border bg-card/85 shadow-[0_-8px_40px_-12px_rgb(15_23_42/0.25),0_2px_6px_rgb(15_23_42/0.06)] backdrop-blur-xl backdrop-saturate-150">
        {children}
      </div>
    </section>
  );

  if (!result) {
    return shell(
      <p className="px-5 py-4 text-sm text-muted-foreground" data-testid="summary-empty">
        {MESSAGES.M0}
      </p>,
    );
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
          className="max-h-[55vh] overflow-auto border-b border-border px-5 pt-5 pb-3 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
        >
          <table className="w-full text-sm tabular-nums">
            <caption className="pb-2 text-left text-sm font-semibold">Loan summary</caption>
            {withPrepay && (
              <thead>
                <tr className="text-xs text-muted-foreground [&>th]:pb-2 [&>th]:text-right [&>th]:font-medium">
                  <td />
                  <th scope="col">Without prepayment</th>
                  <th scope="col">With prepayment</th>
                </tr>
              </thead>
            )}
            <tbody>
              {without.map(([label, value], i) => (
                <tr
                  key={label}
                  className="border-t border-border [&>*]:py-2 [&>td]:pl-4 [&>td]:text-right"
                >
                  <th scope="row" className="text-left font-normal text-muted-foreground">
                    {label}
                  </th>
                  <td>{value}</td>
                  {withPrepay && <td className="font-medium">{withPrepay[i][1]}</td>}
                </tr>
              ))}
              {prepay && (
                <>
                  <tr className="border-t border-border bg-success-soft text-success [&>*]:py-2 [&>td]:pr-2 [&>td]:text-right [&>th]:pl-2">
                    <th scope="row" className="rounded-l-md text-left font-semibold">
                      Interest saved
                    </th>
                    <td colSpan={2} className="rounded-r-md font-bold">
                      {formatCents(interestSaved)}
                    </td>
                  </tr>
                  <tr className="bg-success-soft text-success [&>*]:py-2 [&>td]:pr-2 [&>td]:text-right [&>th]:pl-2">
                    <th scope="row" className="rounded-l-md text-left font-semibold">
                      Months saved
                    </th>
                    <td colSpan={2} className="rounded-r-md font-bold">
                      {monthsSaved}
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center gap-4 px-4 py-3 sm:gap-6 sm:px-5">
        <dl className="flex min-w-0 flex-1 flex-wrap items-end gap-x-6 gap-y-2">
          <Figure
            label="Monthly payment"
            value={formatCents(current.monthlyPaymentCents)}
            valueClassName="text-2xl tracking-tight text-primary sm:text-3xl"
          />
          <Figure
            label="Total interest"
            value={formatCents(current.totalInterestCents)}
            className="hidden sm:block"
            valueClassName="text-base"
          />
          <Figure label="Payoff" value={payoff} valueClassName="text-base" />
          {prepay && (
            <div className="flex items-center gap-2 rounded-xl bg-success-soft px-3 py-1.5 text-success">
              <Sparkles className="size-4 shrink-0" aria-hidden="true" />
              <Figure
                label="Saved"
                value={`${formatCents(interestSaved)} · ${monthsSaved} mo`}
                valueClassName="text-sm text-success"
                className="[&_dt]:text-success/80"
              />
            </div>
          )}
        </dl>
        <Button
          variant="outline"
          size="sm"
          aria-expanded={expanded}
          aria-controls="summary-details"
          onClick={() => setExpanded((e) => !e)}
        >
          <ChevronUp
            aria-hidden="true"
            className={cn(
              'transition-transform motion-reduce:transition-none',
              expanded && 'rotate-180',
            )}
          />
          {expanded ? 'Hide details' : 'Details'}
        </Button>
      </div>
    </>,
  );
}
