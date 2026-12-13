import {
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  RefreshCw,
  TableProperties,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Section } from '@/components/Section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
  /** Loan officers walk customers through every line, so they start with all years open. */
  expandAllByDefault?: boolean;
}

const DASH = '—';
const CELL = 'px-3 py-2 text-right first:pl-4 last:pr-4';

export function ScheduleSection({
  snapshot,
  stale,
  canBuild,
  onBuild,
  expandAllByDefault = false,
}: Props) {
  // Which loan years are open. Reset to the role's default each time the schedule is built or the
  // role changes: every year for a loan officer, only the prepayment year for a borrower.
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [openFor, setOpenFor] = useState<[ScheduleSnapshot | undefined, boolean]>([
    undefined,
    false,
  ]);
  if (snapshot !== openFor[0] || expandAllByDefault !== openFor[1]) {
    setOpenFor([snapshot, expandAllByDefault]);
    const rows = snapshot
      ? (snapshot.result.withPrepayment?.schedule ?? snapshot.result.baseline).rows
      : [];
    const prepay = snapshot?.result.withPrepayment;
    if (expandAllByDefault) setOpen(new Set(rows.map((r) => loanYearOf(r.month))));
    else setOpen(new Set(prepay ? [loanYearOf(prepay.month)] : []));
  }

  const action =
    snapshot && !stale ? undefined : (
      <Button onClick={onBuild} disabled={!canBuild} variant={snapshot ? 'default' : 'outline'}>
        {snapshot ? <RefreshCw /> : <TableProperties />}
        {snapshot ? 'Update schedule' : 'Show schedule'}
      </Button>
    );

  const section = (body: ReactNode) => (
    <Section
      id="schedule-title"
      title="Payment schedule"
      info="Every payment split into principal and interest, grouped by loan year. The schedule updates when you press the button, so it never changes while you type."
      action={action}
    >
      {body}
    </Section>
  );

  if (!snapshot) {
    return section(
      <Card className="px-4 py-3 text-body text-muted-foreground">
        {canBuild
          ? 'The summary updates as you type. Show the schedule when you want the month-by-month detail.'
          : 'Enter a valid loan amount, interest rate and term, then show the schedule.'}
      </Card>,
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

  return section(
    <Card className="overflow-hidden">
      {stale && (
        <div
          id="schedule-stale"
          role="status"
          className="flex items-center gap-2 border-b border-border bg-warning-soft px-4 py-2 text-body text-warning"
        >
          <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
          {canBuild
            ? 'Out of date: your inputs changed. Update the schedule to see the new figures.'
            : 'Out of date: fix the inputs above, then update the schedule.'}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-b border-border py-1.5 pr-2 pl-4">
        <p className="text-body text-muted-foreground">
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

      <div className="max-h-[70vh] overflow-auto" tabIndex={0} role="region" aria-label={caption}>
        <table
          className={cn(
            'w-full border-separate border-spacing-0 text-body whitespace-nowrap tabular-nums transition-opacity',
            stale && 'opacity-60',
          )}
          aria-describedby={stale ? 'schedule-stale' : undefined}
        >
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="[&>th]:sticky [&>th]:top-0 [&>th]:z-10 [&>th]:border-b [&>th]:border-border [&>th]:bg-card [&>th]:font-medium [&>th]:text-subtle-foreground">
              <th scope="col" className={cn(CELL, '!text-left')}>
                Month
              </th>
              <th scope="col" className={cn(CELL, '!text-left')}>
                Date
              </th>
              <th scope="col" className={CELL}>
                Payment
              </th>
              <th scope="col" className={CELL}>
                Principal
              </th>
              <th scope="col" className={CELL}>
                Interest
              </th>
              <th scope="col" className={CELL}>
                Extra payment
              </th>
              <th scope="col" className={CELL}>
                Balance
              </th>
            </tr>
          </thead>

          {groups.map((g) => {
            const isOpen = open.has(g.year);
            const bodyId = `year-${g.year}-months`;
            return (
              <tbody key={g.year}>
                <tr
                  className={cn(
                    'transition-colors hover:bg-muted [&>*]:border-b [&>*]:border-border',
                    isOpen && 'bg-muted',
                  )}
                >
                  <th scope="row" className="py-1 pr-3 pl-2 text-left font-medium">
                    <button
                      type="button"
                      onClick={() => toggle(g.year)}
                      aria-expanded={isOpen}
                      aria-controls={bodyId}
                      className="flex items-center gap-1.5 rounded-md px-2 py-1 outline-none hover:bg-active focus-visible:ring-[3px] focus-visible:ring-ring/35"
                    >
                      <ChevronRight
                        aria-hidden="true"
                        className={cn(
                          'size-3.5 text-subtle-foreground transition-transform duration-150 motion-reduce:transition-none',
                          isOpen && 'rotate-90',
                        )}
                      />
                      Year {g.year}
                      {g.extraCents > 0 && <Badge variant="success">Prepayment</Badge>}
                    </button>
                  </th>
                  <td className={cn(CELL, '!text-left text-muted-foreground')}>
                    {g.firstMonth === g.lastMonth
                      ? date(g.firstMonth)
                      : `${date(g.firstMonth)} – ${date(g.lastMonth)}`}
                  </td>
                  <td className={cn(CELL, 'font-medium')}>{money(g.paymentCents)}</td>
                  <td className={CELL}>{money(g.principalCents)}</td>
                  <td className={CELL}>{money(g.interestCents)}</td>
                  <td className={CELL}>{money(g.extraCents)}</td>
                  <td className={cn(CELL, 'font-medium')}>{money(g.endBalanceCents)}</td>
                </tr>
                {isOpen &&
                  g.rows.map((row, i) => {
                    const isPrepay = prepay?.month === row.month;
                    return (
                      <tr
                        key={row.month}
                        id={i === 0 ? bodyId : undefined}
                        className={cn(
                          'text-muted-foreground motion-safe:animate-in motion-safe:fade-in [&>td]:border-b [&>td]:border-border',
                          isPrepay && 'bg-success-soft font-medium text-foreground',
                        )}
                      >
                        <td className={cn(CELL, '!pl-11 !text-left')}>
                          {isPrepay ? `${row.month} (prepayment)` : row.month}
                        </td>
                        <td className={cn(CELL, '!text-left')}>{date(row.month)}</td>
                        <td className={CELL}>{money(row.paymentCents)}</td>
                        <td className={CELL}>{money(row.principalCents)}</td>
                        <td className={CELL}>{money(row.interestCents)}</td>
                        <td className={cn(CELL, isPrepay && 'font-semibold text-success')}>
                          {money(row.extraCents)}
                        </td>
                        <td className={CELL}>{money(row.balanceCents)}</td>
                      </tr>
                    );
                  })}
              </tbody>
            );
          })}

          <tfoot>
            <tr className="font-semibold [&>*]:sticky [&>*]:bottom-0 [&>*]:bg-muted [&>*]:shadow-[0_-1px_0_var(--border)]">
              <th scope="row" colSpan={2} className={cn(CELL, '!text-left')}>
                Total
              </th>
              <td className={CELL}>{money(payments + extra)}</td>
              <td className={CELL}>{money(principal)}</td>
              <td className={CELL}>{money(interest)}</td>
              <td className={CELL}>{money(extra)}</td>
              <td className={CELL} />
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>,
  );
}
