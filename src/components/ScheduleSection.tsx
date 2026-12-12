import {
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  RefreshCw,
  TableProperties,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { paymentDate, type Result } from '@/lib/calculator';
import { formatCents } from '@/lib/money';
import { cn } from '@/lib/utils';
import { groupByLoanYear, loanYearOf } from '@/lib/yearGroups';

export interface ScheduleSnapshot {
  result: Result;
  startMonth: number;
  startYear: number;
}

interface Props {
  /** The schedule as it was when the button was last pressed. */
  snapshot?: ScheduleSnapshot;
  /** True when the inputs changed after the snapshot was taken. */
  stale: boolean;
  /** True when the current inputs are valid, so the schedule can be (re)built. */
  canBuild: boolean;
  onBuild: () => void;
}

const DASH = '—';

export function ScheduleSection({ snapshot, stale, canBuild, onBuild }: Props) {
  // Which loan years are open. Reset to "only the prepayment year" each time the schedule is built.
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [openFor, setOpenFor] = useState<ScheduleSnapshot | undefined>(undefined);
  if (snapshot !== openFor) {
    setOpenFor(snapshot);
    const prepay = snapshot?.result.withPrepayment;
    setOpen(new Set(prepay ? [loanYearOf(prepay.month)] : []));
  }

  const build = () => onBuild();

  const header = (
    <CardHeader className="border-b border-border">
      <div>
        <CardTitle id="schedule-title">Payment schedule</CardTitle>
        <CardDescription>
          Every payment split into principal and interest, grouped by loan year.
        </CardDescription>
      </div>
      {snapshot && !stale ? null : (
        <Button onClick={build} disabled={!canBuild} size="lg">
          {snapshot ? <RefreshCw /> : <TableProperties />}
          {snapshot ? 'Update schedule' : 'Show schedule'}
        </Button>
      )}
    </CardHeader>
  );

  if (!snapshot) {
    return (
      <Card aria-labelledby="schedule-title" role="region">
        {header}
        <p className="p-6 text-sm text-muted-foreground">
          {canBuild
            ? 'The summary updates as you type. Show the schedule when you want the month-by-month detail.'
            : 'Enter a valid loan amount, interest rate and term, then show the schedule.'}
        </p>
      </Card>
    );
  }

  const { result, startMonth, startYear } = snapshot;
  const prepay = result.withPrepayment;
  const schedule = prepay?.schedule ?? result.baseline;
  const groups = groupByLoanYear(schedule.rows);
  const allOpen = open.size === groups.length;
  const money = (cents: number) => (stale ? DASH : formatCents(cents));
  const date = (m: number) => paymentDate(startMonth, startYear, m);

  let payments = 0;
  let principal = 0;
  let interest = 0;
  let extra = 0;
  for (const g of groups) {
    payments += g.paymentCents;
    principal += g.principalCents;
    interest += g.interestCents;
    extra += g.extraCents;
  }

  const toggle = (year: number) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });

  const caption = prepay
    ? `Schedule with a ${formatCents(prepay.amountCents)} prepayment in month ${prepay.month}`
    : 'Payment schedule';

  return (
    <Card aria-labelledby="schedule-title" role="region">
      {header}

      {stale && (
        <div
          id="schedule-stale"
          role="status"
          className="flex items-center gap-2 border-b border-border bg-warning-soft px-5 py-3 text-sm text-warning sm:px-6"
        >
          <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
          {canBuild
            ? 'Out of date: your inputs changed. Update the schedule to see the new figures.'
            : 'Out of date: fix the inputs above, then update the schedule.'}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 px-5 pt-4 sm:px-6">
        <p className="text-sm text-muted-foreground">
          {stale
            ? `${DASH} payments · ${DASH} years`
            : `${schedule.rows.length} payments · ${groups.length} ${groups.length === 1 ? 'year' : 'years'}`}
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setOpen(allOpen ? new Set() : new Set(groups.map((g) => g.year)))}
        >
          {allOpen ? <ChevronsDownUp /> : <ChevronsUpDown />}
          {allOpen ? 'Collapse all' : 'Expand all'}
        </Button>
      </div>

      <div
        className="m-3 max-h-[70vh] overflow-auto rounded-xl border border-border sm:m-4"
        tabIndex={0}
        role="region"
        aria-label={caption}
      >
        <table
          className={cn(
            'w-full border-separate border-spacing-0 text-sm whitespace-nowrap tabular-nums transition-opacity',
            stale && 'opacity-55',
          )}
          aria-describedby={stale ? 'schedule-stale' : undefined}
        >
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="[&>th]:sticky [&>th]:top-0 [&>th]:z-10 [&>th]:border-b [&>th]:border-border [&>th]:bg-muted [&>th]:px-3 [&>th]:py-2.5 [&>th]:text-right [&>th]:text-xs [&>th]:font-semibold [&>th]:tracking-wide [&>th]:text-muted-foreground [&>th]:uppercase">
              <th scope="col" className="!text-left">
                Month
              </th>
              <th scope="col" className="!text-left">
                Date
              </th>
              <th scope="col">Payment</th>
              <th scope="col">Principal</th>
              <th scope="col">Interest</th>
              <th scope="col">Extra payment</th>
              <th scope="col">Balance</th>
            </tr>
          </thead>

          {groups.map((g) => {
            const isOpen = open.has(g.year);
            const hasPrepay = g.extraCents > 0;
            const bodyId = `year-${g.year}-months`;
            return (
              <tbody key={g.year}>
                <tr
                  className={cn(
                    'bg-card [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-2.5 [&>td]:text-right [&>th]:border-b [&>th]:border-border',
                    isOpen && 'bg-muted/50',
                  )}
                >
                  <th scope="row" className="px-1 py-1 text-left font-semibold">
                    <button
                      type="button"
                      onClick={() => toggle(g.year)}
                      aria-expanded={isOpen}
                      aria-controls={bodyId}
                      className="flex items-center gap-1.5 rounded-md px-2 py-1.5 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <ChevronRight
                        aria-hidden="true"
                        className={cn(
                          'size-4 text-muted-foreground transition-transform motion-reduce:transition-none',
                          isOpen && 'rotate-90',
                        )}
                      />
                      Year {g.year}
                      {hasPrepay && <Badge variant="success">Prepayment</Badge>}
                    </button>
                  </th>
                  <td className="!text-left text-muted-foreground">
                    {g.firstMonth === g.lastMonth
                      ? date(g.firstMonth)
                      : `${date(g.firstMonth)} – ${date(g.lastMonth)}`}
                  </td>
                  <td className="font-medium">{money(g.paymentCents)}</td>
                  <td>{money(g.principalCents)}</td>
                  <td>{money(g.interestCents)}</td>
                  <td>{money(g.extraCents)}</td>
                  <td className="font-medium">{money(g.endBalanceCents)}</td>
                </tr>
                {isOpen &&
                  g.rows.map((row, i) => {
                    const isPrepay = prepay?.month === row.month;
                    return (
                      <tr
                        key={row.month}
                        id={i === 0 ? bodyId : undefined}
                        className={cn(
                          'text-muted-foreground motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 [&>td]:border-b [&>td]:border-border/60 [&>td]:px-3 [&>td]:py-2 [&>td]:text-right',
                          isPrepay && 'bg-success-soft font-medium text-foreground',
                        )}
                      >
                        <td className="!text-left !pl-10">
                          {isPrepay ? `${row.month} (prepayment)` : row.month}
                        </td>
                        <td className="!text-left">{date(row.month)}</td>
                        <td>{money(row.paymentCents)}</td>
                        <td>{money(row.principalCents)}</td>
                        <td>{money(row.interestCents)}</td>
                        <td className={cn(isPrepay && 'font-semibold text-success')}>
                          {money(row.extraCents)}
                        </td>
                        <td>{money(row.balanceCents)}</td>
                      </tr>
                    );
                  })}
              </tbody>
            );
          })}

          <tfoot>
            <tr className="font-semibold [&>*]:sticky [&>*]:bottom-0 [&>*]:border-t [&>*]:border-border [&>*]:bg-muted [&>*]:px-3 [&>*]:py-2.5 [&>*]:text-right">
              <th scope="row" colSpan={2} className="!text-left">
                Total
              </th>
              <td>{money(payments + extra)}</td>
              <td>{money(principal)}</td>
              <td>{money(interest)}</td>
              <td>{money(extra)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}
