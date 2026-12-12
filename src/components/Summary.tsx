import type { Schedule } from '../lib/amortization.ts';
import { paymentDate, type Result } from '../lib/calculator.ts';
import { formatCents } from '../lib/money.ts';

interface Props {
  result: Result;
  startMonth: number;
  startYear: number;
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

export function Summary({ result, startMonth, startYear }: Props) {
  const { baseline, withPrepayment } = result;
  const base = figures(baseline, startMonth, startYear);

  if (!withPrepayment) {
    return (
      <section className="summary" aria-labelledby="summary-title">
        <h2 id="summary-title" className="visually-hidden">
          Loan summary
        </h2>
        <p className="hero">
          <span className="hero__label">Monthly payment</span>
          <span className="hero__value">{formatCents(baseline.monthlyPaymentCents)}</span>
        </p>
        <table className="figures">
          <tbody>
            {base.slice(1).map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    );
  }

  const after = withPrepayment.schedule;
  const withFigures = figures(after, startMonth, startYear);
  const interestSaved = baseline.totalInterestCents - after.totalInterestCents;
  const monthsSaved = baseline.rows.length - after.rows.length;

  return (
    <section className="summary" aria-labelledby="summary-title">
      <h2 id="summary-title" className="visually-hidden">
        Loan summary
      </h2>
      <table className="figures figures--compare">
        <thead>
          <tr>
            <td />
            <th scope="col">Without prepayment</th>
            <th scope="col">With prepayment</th>
          </tr>
        </thead>
        <tbody>
          {base.map(([label, value], i) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{value}</td>
              <td>{withFigures[i][1]}</td>
            </tr>
          ))}
          <tr className="figures__saved">
            <th scope="row">Interest saved</th>
            <td colSpan={2}>{formatCents(interestSaved)}</td>
          </tr>
          <tr className="figures__saved">
            <th scope="row">Months saved</th>
            <td colSpan={2}>{monthsSaved}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
