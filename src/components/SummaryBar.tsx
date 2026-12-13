import { ChevronUp } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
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
      <dt className="text-label font-medium text-subtle-foreground">{label}</dt>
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

/** The summary, floating at the bottom of the screen so it stays visible while editing. */
export function SummaryBar({ result, startMonth, startYear }: Props) {
  const [expanded, setExpanded] = useState(false);

  const shell = (children: ReactNode) => (
    <section aria-label="Loan summary" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:pb-4">
      <div className="mx-auto max-w-[768px] rounded-lg border border-border bg-card/95 shadow-float backdrop-blur-md">
        {children}
      </div>
    </section>
  );

  if (!result) {
    return shell(<p className="px-4 py-3 text-body text-muted-foreground">{MESSAGES.M0}</p>);
  }

  const base = result.baseline;
  const prepay = result.withPrepayment;
  const current = prepay?.schedule ?? base;
  const payoff = paymentDate(startMonth, startYear, current.rows.length);
  const interestSaved = prepay ? base.totalInterestCents - prepay.schedule.totalInterestCents : 0;
  const monthsSaved = prepay ? base.rows.length - prepay.schedule.rows.length : 0;
  const without = figures(base, startMonth, startYear);
  const withPrepay = prepay ? figures(prepay.schedule, startMonth, startYear) : undefined;
  const ROW = '[&>*]:border-t [&>*]:border-border [&>*]:py-2 [&>td]:pl-4 [&>td]:text-right';

  return shell(
    <>
      {expanded && (
        <div
          id="summary-details"
          className="max-h-[55vh] overflow-auto border-b border-border px-4 pt-3 pb-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
        >
          <table className="w-full text-body tabular-nums">
            <caption className="pb-2 text-left text-section font-semibold">Loan summary</caption>
            {withPrepay && (
              <thead>
                <tr className="text-label text-subtle-foreground [&>th]:pb-1.5 [&>th]:text-right [&>th]:font-medium">
                  <td />
                  <th scope="col">Without prepayment</th>
                  <th scope="col">With prepayment</th>
                </tr>
              </thead>
            )}
            <tbody>
              {without.map(([label, value], i) => (
                <tr key={label} className={ROW}>
                  <th scope="row" className="text-left font-normal text-muted-foreground">
                    {label}
                  </th>
                  <td>{value}</td>
                  {withPrepay && <td className="font-medium">{withPrepay[i][1]}</td>}
                </tr>
              ))}
              {prepay && (
                <>
                  <tr className={cn(ROW, 'font-semibold text-success')}>
                    <th scope="row" className="text-left">
                      Interest saved
                    </th>
                    <td colSpan={2}>{formatCents(interestSaved)}</td>
                  </tr>
                  <tr className={cn(ROW, 'font-semibold text-success')}>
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

      <div className="flex items-center gap-4 py-2.5 pr-2.5 pl-4">
        <dl className="flex min-w-0 flex-1 flex-wrap items-end gap-x-6 gap-y-1">
          <Figure
            label="Monthly payment"
            value={formatCents(current.monthlyPaymentCents)}
            valueClassName="text-figure tracking-tight"
          />
          <Figure
            label="Total interest"
            value={formatCents(current.totalInterestCents)}
            className="hidden sm:block"
          />
          <Figure label="Payoff" value={payoff} />
          {prepay && (
            <div className="min-w-0">
              <dt className="text-label font-medium text-subtle-foreground">Saved</dt>
              <dd key={interestSaved} className="motion-safe:animate-in motion-safe:fade-in">
                <Badge variant="success" className="text-body">
                  {formatCents(interestSaved)} · {monthsSaved} mo
                </Badge>
              </dd>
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
