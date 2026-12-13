# App roles

The Loan Payment & Prepayment Calculator estimates the monthly payment on a fixed-rate loan in
US dollars. It also shows a month-by-month schedule and what one lump-sum prepayment would save.

The app has no login and stores no data on a server, so the roles below don't differ in
permissions. A switch in the top bar ("I am a: Borrower / Loan officer") lets the user say
which role they are in. It changes emphasis and defaults, never a calculated figure: the
wording of the intro and info tips, which figures the summary bar shows first, and how much of
the schedule is open. The choice, and the light/dark theme choice, are remembered in the
browser. The roles differ in the job they come to do and in what they need to trust the
result, and those needs drive the product decisions listed under each role.

## Borrower

**Who:** a person deciding whether to take a loan (a mortgage, auto loan or personal loan), or
whether to put a lump sum toward a loan they already have.

**What they come to do:**

- Find out whether the monthly payment fits their budget.
- See how much the loan costs in total, not only per month.
- Decide whether a lump-sum prepayment is worth it, and when to make it.

**What they need from the app:**

- Results that appear as they type, so they can try different amounts, rates and terms.
- Plain labels and plain error messages that say what to fix.
- The interest saved and months saved shown as figures, not left for them to work out.
- A clear statement of what the estimate leaves out (taxes, insurance, fees), so it isn't
  mistaken for a quote.

**Product decisions this role drives:**

- Live recalculation of the summary, with no Calculate button. The long schedule is built
  only when asked for (**Show schedule**), so it never jumps while the user types; when the
  inputs change it is marked out of date until **Update schedule** is pressed.
- A summary bar fixed to the bottom of the screen. For a Borrower it shows the monthly
  payment, total interest, payoff date and, with a prepayment, **You save** (interest saved
  and months sooner). Its **Details** table shows the loan with and without the prepayment,
  side by side, with the interest saved and months saved.
- The schedule grouped by loan year, collapsed by default, with only the prepayment's year
  open, so a 30-year schedule starts as 30 short rows.
- Plain-language intro, tips and footnote: "an estimate, not a quote".
- Empty fields on first load, with example values only as placeholders. A prefilled default
  could be mistaken for a recommendation.

## Loan Officer

**Who:** someone at a bank or credit union who quotes loans to customers and walks them through
the numbers.

**What they come to do:**

- Produce exact figures for a quote: monthly payment, total interest and payoff date.
- Show a customer a schedule they can explain line by line.
- Answer "what if I pay $X extra in month Y?" during a conversation.

**What they need from the app:**

- Figures that are exact to the cent. In the schedule, the payments add up to the total paid,
  the interest adds up to the total interest, the principal adds up to the loan amount, and the
  balance ends at exactly $0.00.
- A final payment that is shown on its own line when rounding has adjusted it, so a customer
  isn't surprised later.
- Interest rates in eighths of a percent (for example 6.125%), as rates are quoted.
- A first payment month, so the schedule shows real dates.

**Product decisions this role drives:**

- All money is calculated in whole cents with a single, documented rounding rule.
- A totals row at the bottom of the schedule.
- For a Loan Officer, the summary bar also shows the final payment and total paid, and every
  year of the schedule is open by default. The tips and footnote state the rounding rule and
  the final-payment adjustment.
- APR is accepted with up to 3 decimal places.

## Who this app is not for

- **Lenders working out a borrower's eligibility or affordability.** The app doesn't ask
  about income, debts or credit.
- **Anyone who needs a binding quote or a full mortgage payment.** The app leaves out taxes,
  insurance, PMI, fees, points and prepayment penalties.
- **Holders of daily-interest loans.** Many auto loans charge interest daily. This app charges
  interest monthly at APR ÷ 12, as standard US mortgages do.
