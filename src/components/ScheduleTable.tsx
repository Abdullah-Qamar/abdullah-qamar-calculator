import type { Schedule } from '../lib/amortization.ts';
import { paymentDate } from '../lib/calculator.ts';
import { formatCents } from '../lib/money.ts';

interface Props {
  schedule: Schedule;
  startMonth: number;
  startYear: number;
  prepayment?: { month: number; amountCents: number };
}

export function ScheduleTable({ schedule, startMonth, startYear, prepayment }: Props) {
  let principal = 0;
  let interest = 0;
  let extra = 0;
  let payments = 0;
  for (const row of schedule.rows) {
    principal += row.principalCents;
    interest += row.interestCents;
    extra += row.extraCents;
    payments += row.paymentCents;
  }

  const caption = prepayment
    ? `Schedule with a ${formatCents(prepayment.amountCents)} prepayment in month ${prepayment.month}`
    : 'Payment schedule';

  return (
    <section className="schedule" aria-label="Payment schedule">
      <div className="schedule__scroll" tabIndex={0} role="region" aria-label={caption}>
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Date</th>
              <th scope="col">Payment</th>
              <th scope="col">Principal</th>
              <th scope="col">Interest</th>
              <th scope="col">Extra payment</th>
              <th scope="col">Balance</th>
            </tr>
          </thead>
          <tbody>
            {schedule.rows.map((row) => {
              const isPrepay = prepayment?.month === row.month;
              return (
                <tr key={row.month} className={isPrepay ? 'is-prepayment' : undefined}>
                  <td>{isPrepay ? `${row.month} (prepayment)` : row.month}</td>
                  <td>{paymentDate(startMonth, startYear, row.month)}</td>
                  <td>{formatCents(row.paymentCents)}</td>
                  <td>{formatCents(row.principalCents)}</td>
                  <td>{formatCents(row.interestCents)}</td>
                  <td>{formatCents(row.extraCents)}</td>
                  <td>{formatCents(row.balanceCents)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2}>
                Total
              </th>
              <td>{formatCents(payments + extra)}</td>
              <td>{formatCents(principal)}</td>
              <td>{formatCents(interest)}</td>
              <td>{formatCents(extra)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
