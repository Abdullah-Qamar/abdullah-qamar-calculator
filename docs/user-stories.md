# User stories

Roles are described in [app-roles.md](app-roles.md) and jobs in
[jobs-to-be-done.md](jobs-to-be-done.md).

**Status values**

- **Implemented**: every acceptance criterion passes in the running app and has an automated
  test.
- **Not implemented**: out of scope, or not finished.
- **Planned**: in scope but not built yet. No story will keep this status at delivery.

Each acceptance criterion has an ID (for example AC-1.2). Each E2E or unit test names the ID it
covers.

## Calculation rules

These rules apply to every story. They are written once here so the criteria can refer to them.

| #   | Rule                                                                                                                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | All money is calculated in whole cents. Rounding is half-up to the nearest cent (0.5 cents rounds up).                                                                                        |
| R2  | Monthly rate = APR ÷ 12. Each month's interest = remaining balance × monthly rate, rounded per R1.                                                                                            |
| R3  | Monthly payment = the standard fixed-rate amortization formula, rounded per R1. At 0% APR, the monthly payment = loan amount ÷ number of months, rounded per R1.                              |
| R4  | If the payment from R3 would pay the loan off before the last month of the term, it is reduced by one cent. This guarantees the schedule has exactly as many payments as the term has months. |
| R5  | The final payment = the remaining balance + that month's interest. It may be more or less than the regular monthly payment. The balance after the final payment is exactly $0.00.             |
| R6  | A prepayment in month k is applied after month k's regular payment. It reduces the balance directly. The monthly payment stays the same, so the loan ends sooner.                             |
| R7  | The most you can prepay in month k is the balance remaining after month k's regular payment. Prepaying exactly that amount pays the loan off in month k.                                      |
| R8  | Payment month 1 is the chosen first payment month. Month m is m − 1 months after it. Dates are shown as "Mon YYYY" (for example "Jan 2027").                                                  |
| R9  | Interest saved = total interest without the prepayment − total interest with it. Months saved = number of payments without the prepayment − number of payments with it.                       |
| R10 | Money is displayed in US format with a dollar sign, comma separators and 2 decimals (for example $1,896.20).                                                                                  |

## Input rules

| Input               | Accepted                                                                                                                                                                                             | Range                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Loan amount         | Digits with optional commas, an optional leading `$` and up to 2 decimals. Spaces at either end are ignored. When the field is left, a valid amount is rewritten with comma separators (see AC-1.9). | $1,000 to $100,000,000                  |
| Interest rate (APR) | Digits with up to 3 decimals and an optional trailing `%`. Spaces at either end are ignored.                                                                                                         | 0% to 36%                               |
| Loan term           | A whole number, with a unit toggle inside the field: Years (default) or Months. Each click switches the unit.                                                                                        | 1 to 30 years, or 1 to 360 months       |
| First payment month | A month dropdown and a year dropdown. The default is the month after today.                                                                                                                          | Jan 2026 to Dec 2060                    |
| Prepayment amount   | Optional. Same format as the loan amount, and rewritten the same way when the field is left.                                                                                                         | More than $0.00, up to the R7 maximum   |
| Prepayment month    | Optional. A whole number (a payment number, not a calendar month).                                                                                                                                   | 1 to (number of months in the term − 1) |

## Fixed messages

The criteria below quote these messages exactly.

| ID  | Message                                                    |
| --- | ---------------------------------------------------------- |
| M0  | Your monthly payment and totals will appear here.          |
| M1  | Enter a loan amount.                                       |
| M2  | Enter the loan amount as a number, like 250000.            |
| M3  | Loan amount can't have more than 2 decimal places.         |
| M4  | Loan amount must be between $1,000 and $100,000,000.       |
| M5  | Enter an interest rate.                                    |
| M6  | Enter the interest rate as a number, like 6.5.             |
| M7  | Interest rate can't have more than 3 decimal places.       |
| M8  | Interest rate must be between 0% and 36%.                  |
| M9  | Enter a loan term.                                         |
| M10 | Loan term must be a whole number.                          |
| M11 | Loan term must be between 1 and 30 years.                  |
| M12 | Loan term must be between 1 and 360 months.                |
| M13 | Enter the month for this prepayment.                       |
| M14 | Enter the prepayment amount.                               |
| M15 | Enter the prepayment amount as a number, like 5000.        |
| M16 | Prepayment can't have more than 2 decimal places.          |
| M17 | Prepayment must be more than $0.00.                        |
| M18 | Prepayment month must be a whole number from 1 to {n − 1}. |
| M19 | The most you can prepay in month {k} is {maximum}.         |
| M20 | Prepayment isn't available for a 1-month loan.             |

## Worked examples

The criteria use these inputs. All of them use a first payment month of Jan 2027.

| ID  | Loan amount | APR  | Term      | Notes                                     |
| --- | ----------- | ---- | --------- | ----------------------------------------- |
| E1  | $300,000    | 6.5% | 30 years  | A typical mortgage                        |
| E2  | $25,000     | 7%   | 60 months | A typical auto loan                       |
| E3  | $10,000     | 0%   | 12 months | 0% APR                                    |
| E4  | $1,000      | 10%  | 30 years  | Triggers the one-cent step-down rule (R4) |
| E5  | $1,000      | 12%  | 1 month   | Single payment, no prepayment possible    |

---

## US-1. Calculate the monthly payment

**Status:** Implemented
**Roles:** Borrower, Loan Officer
**Jobs:** J1, J4

> As a borrower, I want to enter a loan amount, interest rate and term and see the monthly
> payment, so I can tell whether the loan fits my budget.

**Acceptance criteria**

- **AC-1.1** Given the inputs of E1, when all three are entered, then the monthly payment
  shows **$1,896.20**.
- **AC-1.2** Given the inputs of E2 (term entered as 60 with the unit Months), when they are
  entered, then the monthly payment shows **$495.03**.
- **AC-1.3** Given the inputs of E3, when they are entered, then the monthly payment shows
  **$833.33**.
- **AC-1.4** Given the inputs of E4, when they are entered, then the monthly payment shows
  **$8.77** (R4 reduces it from $8.78) and the final payment shows **$22.61**.
- **AC-1.5** Given the loan amount is entered as `$300,000`, `300,000.00` or `300000` (with
  spaces), and the rest of E1 is entered, then the monthly payment shows **$1,896.20**.
- **AC-1.6** Given the APR is entered as `6.5%` and the rest of E1 is entered, then the
  monthly payment shows **$1,896.20**.
- **AC-1.7** Given an APR of `6.125` with $300,000 over 30 years, then the result is shown
  (3 decimal places are accepted).
- **AC-1.8** Given the page has just loaded, then all input fields are empty, no error
  messages are shown, and the results area shows M0.
- **AC-1.9** Given a loan amount or prepayment amount that parses as a number (whatever its
  range), when the field is left, then it is rewritten with comma separators and no `$`:
  `300000` becomes `300,000`, `$300000` becomes `300,000`, `1234.5` becomes `1,234.50` and
  `20000.00` becomes `20,000`. Text that does not parse (for example `abc` or `1.234`) and
  negative amounts are left as typed. Rewriting never changes whether the value is valid or
  any result.

## US-2. See a loan summary

**Status:** Implemented
**Roles:** Borrower, Loan Officer
**Jobs:** J2, J4

> As a borrower, I want to see the total interest, the total I'll pay and when the loan ends,
> so I understand what the loan really costs.

The summary is a bar fixed to the bottom of the screen. The bar shows the headline figures for
the chosen role (AC-2.10). Its **Details** button opens the full summary table, which is where
AC-2.1 to AC-2.8 read their figures. All summary figures update as the user types.

**Acceptance criteria**

- **AC-2.1** Given E1, then the summary shows: monthly payment **$1,896.20**, final payment
  **$1,900.91**, total interest **$382,636.71**, total paid **$682,636.71**, number of
  payments **360**, payoff date **Dec 2056**.
- **AC-2.2** Given E2, then the summary shows: monthly payment **$495.03**, final payment
  **$495.05**, total interest **$4,701.82**, total paid **$29,701.82**, number of payments
  **60**, payoff date **Dec 2031**.
- **AC-2.3** Given E3, then the summary shows: total interest **$0.00**, total paid
  **$10,000.00**, final payment **$833.37**.
- **AC-2.4** Given E5, then the summary shows: monthly payment **$1,010.00**, final payment
  **$1,010.00**, total interest **$10.00**, number of payments **1**, payoff date
  **Jan 2027**.
- **AC-2.5** Given E1 with the first payment month changed to Jun 2030, then the payoff date
  shows **May 2060** and no other summary figure changes.
- **AC-2.6** Given any valid inputs, then total paid = loan amount + total interest, to the
  cent.
- **AC-2.7** Given there is no valid prepayment, then the details table has a single column of
  figures: monthly payment, final payment, total interest, total paid, number of payments
  and payoff date.
- **AC-2.8** Given a valid prepayment, then the details table has two columns, **Without
  prepayment** and **With prepayment**, each with the same six figures as AC-2.7. Below them
  are two more rows: **Interest saved** and **Months saved** (R9). The monthly payment is the
  same in both columns (R6).
- **AC-2.9** Given the first payment month dropdowns, then the year dropdown lists 2026 to
  2060 and nothing earlier, and on page load the month and year are set to the month after
  today.

- **AC-2.10** Given valid inputs, then the bar shows these figures (with a valid prepayment,
  the figures are the ones with the prepayment):

  | Role         | Figures in the bar                                                                                                                            | Hidden below 640 px wide  |
  | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
  | Borrower     | Monthly payment, Total interest, Payoff, and with a valid prepayment **You save**: the interest saved and "{months saved} mo sooner"          | Total interest            |
  | Loan officer | Monthly payment, Final payment, Total interest (with "−{interest saved} saved" under it when there is a valid prepayment), Total paid, Payoff | Final payment, Total paid |

  Every figure hidden on a narrow screen is still in the details table.

- **AC-2.11** Given the bar, when **Details** is pressed, then the details table opens above
  the figures, the button reads **Hide details** on one line and has `aria-expanded="true"`,
  and the button's width and the figures' positions do not change. Pressing it again closes
  the table.
- **AC-2.12** Given any input is empty or invalid, then the bar shows only M0.
- **AC-2.13** Given a screen at least 640 px wide, when the figures change (for example the term
  unit is switched between Years and Months), then each figure in the bar and each value column
  in the details table keeps its position and width, as long as the new values have no more
  characters than: monthly and final payment 10 (`$10,861.50`), total interest and total paid
  13 (`$1,234,567.89`), interest saved 11, payoff date 8.

## US-3. See the month-by-month schedule

**Status:** Implemented
**Roles:** Loan Officer, Borrower
**Jobs:** J5

> As a loan officer, I want a schedule that splits every payment into principal and interest,
> so I can explain to a customer where their money goes.

**Acceptance criteria**

The schedule is shown on request, not while typing: the **Show schedule** button builds it
from the current inputs. Payments are grouped by loan year (payments 1–12 are Year 1, 13–24
are Year 2, and so on). Each year row shows the year's dates and its totals, and expands to
show its monthly rows.

- **AC-3.1** Given E1, when **Show schedule** is pressed and every year is expanded, then the
  schedule has **30** year rows and **360** payment rows, plus a header row and a totals row.
  The columns are Month, Date, Payment, Principal, Interest, Extra payment and Balance. The
  line above the table reads "360 payments · 30 years".
- **AC-3.2** Given E1, then row 1 shows: Month **1**, Date **Jan 2027**, Payment
  **$1,896.20**, Principal **$271.20**, Interest **$1,625.00**, Extra payment **$0.00**,
  Balance **$299,728.80**.
- **AC-3.3** Given E1, then row 360 shows: Date **Dec 2056**, Payment **$1,900.91**, Interest
  **$10.24**, Principal **$1,890.67**, Balance **$0.00**.
- **AC-3.4** Given any valid inputs without a prepayment, then the totals row shows: Payment
  total = total paid in the summary, Interest total = total interest in the summary,
  Principal total = the loan amount, and the last row's balance is **$0.00**.
- **AC-3.5** Given any valid inputs, then on every row, Principal + Interest = Payment, and the
  balance equals the previous row's balance − Principal − Extra payment.
- **AC-3.6** Given the schedule is taller than 70% of the screen, then it scrolls inside its
  own box, and the header row and the totals row stay visible while scrolling.
- **AC-3.7** Given a schedule is shown, then the years open by default depend on the role:
  for a Borrower every year is collapsed except the year with the prepayment (if any); for a
  Loan Officer every year is expanded. **Expand all** / **Collapse all** opens or closes every
  year, and each year row is a button with `aria-expanded`. The defaults are applied again
  when a new schedule is shown or the role changes.
- **AC-3.8** Given each year row, then it shows the year's date range (for example "Jan 2027 –
  Dec 2027"), the sums of Payment, Principal, Interest and Extra payment for that year, and
  the balance at the end of the year.
- **AC-3.9** Given no schedule has been shown yet, then the section shows a line of text and no
  table: "Enter a valid loan amount, interest rate and term, then show the schedule." while
  the inputs are invalid (and **Show schedule** is disabled), or "The summary updates as you
  type. Show the schedule when you want the month-by-month detail." once they are valid.

## US-4. See what one lump-sum prepayment saves

**Status:** Implemented
**Roles:** Borrower, Loan Officer
**Jobs:** J3, J6

> As a borrower, I want to enter a one-time prepayment and the month I'd make it, so I can see
> how much interest it saves and how much sooner the loan ends.

**Acceptance criteria**

- **AC-4.1** Given E1 and a prepayment of **$20,000** in month **12**, then the summary
  shows: interest saved **$91,624.68**, months saved **58**; payoff date **Dec 2056**
  without the prepayment and **Feb 2052** with it; number of payments **360** without and
  **302** with.
- **AC-4.2** Given E2 and a prepayment of **$5,000** in month **12**, then the summary
  shows: interest saved **$1,383.88**, months saved **12**, payoff date with the prepayment
  **Dec 2030**.
- **AC-4.3** Given E2 and a prepayment of **$20,672.55** in month **12** (exactly the R7
  maximum), then the loan is paid off in month 12: months saved **48**, interest saved
  **$3,088.91**, payoff date with the prepayment **Dec 2027**, and the schedule ends at row 12
  with balance **$0.00**.
- **AC-4.4** Given E1 and a prepayment of **$100** in month **355**, then the summary shows
  months saved **0** and interest saved **$2.75**.
- **AC-4.5** Given E3 and a prepayment of **$1,000** in month **6**, then the summary shows
  interest saved **$0.00** and months saved **1**.
- **AC-4.6** Given a valid prepayment, then the summary switches to the two-column layout of
  AC-2.8, and the **Without prepayment** column shows the same figures as before the
  prepayment was entered.
- **AC-4.7** Given a valid prepayment, when the schedule is shown, then it is the schedule with
  the prepayment. Its table caption (read by screen readers) reads "Schedule with a {amount}
  prepayment in month {k}". The year containing the prepayment is marked with a
  **Prepayment** badge. The prepayment month's row shows the amount in the Extra payment
  column, and the Month column reads "{k} (prepayment)".
- **AC-4.8** Given a valid prepayment, then in the totals row the Payment total (which
  includes the extra payment) = the total paid with the prepayment, Principal total + Extra
  payment total = the loan amount, and the last row's balance is **$0.00**. In each year row
  and month row, Payment is the regular payment only; the extra payment is in its own column.
- **AC-4.9** Given both prepayment fields are empty, then the summary has a single column
  (AC-2.7), no prepayment error is shown, and the schedule caption reads "Payment schedule".
- **AC-4.10** Given E5 (a 1-month loan), then the prepayment fields are disabled and M20 is
  shown.

## US-5. Get clear messages for invalid input

**Status:** Implemented
**Roles:** Borrower, Loan Officer
**Jobs:** J7

> As a borrower, I want each mistake explained next to the field it's in, so I can fix it
> without guessing.

Errors appear when the user leaves a field (on blur). Once a field shows an error, the error
updates as the user types and disappears as soon as the value is valid.

**Acceptance criteria**

- **AC-5.1** Loan amount. Given the field is left (blurred) with the value shown, then the
  message shown under it is:

  | Value       | Message |
  | ----------- | ------- |
  | (empty)     | M1      |
  | `abc`       | M2      |
  | `12a00`     | M2      |
  | `1e5`       | M2      |
  | `1000.555`  | M3      |
  | `999.99`    | M4      |
  | `-5000`     | M4      |
  | `100000001` | M4      |

- **AC-5.2** Interest rate. Given the field is left with the value shown, then:

  | Value    | Message |
  | -------- | ------- |
  | (empty)  | M5      |
  | `six`    | M6      |
  | `6.1255` | M7      |
  | `36.001` | M8      |
  | `-1`     | M8      |

  The values `0` and `36` are accepted.

- **AC-5.3** Loan term. Given the field is left with the value shown, then:

  | Value   | Unit   | Message |
  | ------- | ------ | ------- |
  | (empty) | Years  | M9      |
  | `2.5`   | Years  | M10     |
  | `0`     | Years  | M11     |
  | `31`    | Years  | M11     |
  | `0`     | Months | M12     |
  | `361`   | Months | M12     |

- **AC-5.4** Prepayment. Given E1 is entered and the prepayment fields are left with the
  values shown, then:

  | Amount    | Month | Message on amount                                          | Message on month     |
  | --------- | ----- | ---------------------------------------------------------- | -------------------- |
  | `5000`    | empty | none                                                       | M13                  |
  | empty     | `12`  | M14                                                        | none                 |
  | `abc`     | `12`  | M15                                                        | none                 |
  | `100.555` | `12`  | M16                                                        | none                 |
  | `0`       | `12`  | M17                                                        | none                 |
  | `5000`    | `0`   | none                                                       | M18 with n − 1 = 359 |
  | `5000`    | `360` | none                                                       | M18 with n − 1 = 359 |
  | `300000`  | `12`  | M19: "The most you can prepay in month 12 is $296,646.88." | none                 |

- **AC-5.5** Given any input is empty or invalid, then the summary bar shows M0 and no figures,
  and **Show schedule** is disabled. A schedule that was already shown stays on the page but is
  marked out of date (AC-6.8), with the message "Out of date: fix the inputs above, then
  update the schedule." and **Update schedule** disabled.
- **AC-5.6** Given the loan inputs are valid and the prepayment is invalid or only half
  entered, then the summary has a single column (AC-2.7) and the schedule is the one without
  the prepayment.
- **AC-5.7** Given any combination of inputs, then the text "NaN", "Infinity" or "undefined"
  never appears on the page, and the browser console logs no errors.
- **AC-5.8** Given a field with an error, then the field is marked invalid (`aria-invalid`),
  the message is linked to it (`aria-describedby`), and the message includes text, not only
  a color change.

## US-6. Edit any input and see everything update

**Status:** Implemented
**Roles:** Borrower, Loan Officer
**Jobs:** J1, J2, J6

> As a loan officer, I want to change one input and see every result update immediately, so I
> can answer "what if" questions while talking to a customer.

**Acceptance criteria**

- **AC-6.1** Given E1 with the schedule shown, when the term is changed to 15 (years), then
  without pressing a button the monthly payment and summary update, and the schedule is marked
  out of date (AC-6.8). When **Update schedule** is pressed, the schedule has **180** payment
  rows.
- **AC-6.2** Given E1 is showing, when the APR is changed to `7`, then the monthly payment
  updates. No Calculate button exists on the page; the only button that recalculates
  anything is the schedule's.
- **AC-6.3** Given E1 is showing, when the loan amount is cleared, then the results disappear
  and M0 is shown. When `300000` is typed again, the E1 results reappear.
- **AC-6.4** Given E1 with a valid prepayment in month 200, when the term is changed to 10
  years, then M18 (with n − 1 = 119) is shown on the prepayment month, and the summary (single
  column) and the schedule for the 10-year loan without the prepayment are shown.
- **AC-6.5** Given E2 with a prepayment of $5,000 in month 12, when the loan amount is changed
  to `5000`, then M19 is shown on the prepayment amount ("The most you can prepay in month 12
  is $4,134.46."), and the summary goes back to a single column.
- **AC-6.6** Given a term of `30` in Years, when the unit toggle (labelled "Years, switch to
  months") is pressed, then it reads **Months**, the value stays `30`, the term is treated as
  30 months, and the results update (30 payments). Pressing it again switches back to Years.
  The toggle keeps the same width for both units.
- **AC-6.7** Given an invalid field showing an error, when the value is corrected, then the
  error disappears and the results appear, without leaving the field.
- **AC-6.8** Given a schedule is shown, when any input changes the result, then the schedule
  is marked out of date: a status message (`role="status"`) reads "Out of date: your inputs
  changed. Update the schedule to see the new figures.", every money figure and the payment
  count are replaced by "—", the table is dimmed, and the button reads **Update schedule**.
  The schedule never changes while the user types.
- **AC-6.9** Given a schedule marked out of date, when the inputs are changed back to the
  values it was built from, then it is no longer marked out of date, without pressing a
  button.

## US-7. Use the calculator by keyboard, screen reader or phone

**Status:** Implemented
**Roles:** Borrower, Loan Officer
**Jobs:** J8

> As a borrower using a keyboard, a screen reader or a phone, I want the calculator to work
> the same way for me, so I get the same answer as anyone else.

**Acceptance criteria**

- **AC-7.1** Given the page has loaded, when only the keyboard is used (Tab, Shift+Tab, typing
  and arrow keys in the dropdowns), then E1 with a prepayment can be entered and the results
  are shown.
- **AC-7.2** Given every input, then it has a visible label that is linked to it (the input
  can be found by its label text).
- **AC-7.3** Given the summary updates, then the change is announced politely to screen
  readers (`aria-live="polite"`) at most once per pause in typing, not on every keystroke.
  The schedule is not announced.
- **AC-7.4** Given the schedule, then it is a `<table>` with a `<caption>` and header cells
  with `scope="col"`. The prepayment row is marked with text, not only a highlight.
- **AC-7.5** Given a 375 px wide screen with E1 showing, then the page does not scroll
  sideways. The schedule scrolls sideways inside its own container if it needs to.
- **AC-7.6** Given the page, then all text meets WCAG 2.2 AA text contrast (SC 1.4.3: 4.5:1,
  or 3:1 for large text).

  > **Known gap (accepted by the product owner):** the outlines of text fields and dropdowns
  > are deliberately faint (about 1.3:1 against the page in both themes), so they do not meet
  > SC 1.4.11 non-text contrast (3:1). Every field still has a visible text label above it and
  > a 3 px focus ring when focused.

## US-14. Choose my role

**Status:** Implemented
**Roles:** Borrower, Loan Officer
**Jobs:** J4, J5

> As a loan officer, I want to tell the calculator I'm quoting a customer, so it shows the
> figures I quote from first.

**Acceptance criteria**

- **AC-14.1** Given the page, then the top bar has a two-option switch labelled "I am a" with
  **Borrower** and **Loan officer** ("Officer" below 640 px wide). Borrower is selected on the
  first visit.
- **AC-14.2** Given a role is chosen, when the page is reloaded, then the same role is
  selected (it is remembered in this browser).
- **AC-14.3** Given the role changes, then the intro text, the section info tips and the
  footnote under the schedule change to that role's wording; the summary bar shows that role's
  figures (AC-2.10); and the schedule's open years follow that role's default (AC-3.7).
- **AC-14.4** Given any inputs, when the role changes, then no calculated figure changes.

## US-15. Use a light or dark theme

**Status:** Implemented
**Roles:** Borrower, Loan Officer
**Jobs:** J8

> As a borrower using the app at night, I want a dark theme, so the screen is comfortable to
> read.

**Acceptance criteria**

- **AC-15.1** Given the page, then the top bar has a theme menu button (labelled "Theme:
  {current choice}") with three options: **Light**, **Dark** and **System**. System is the
  default and follows the operating system's setting, including when it changes while the
  page is open.
- **AC-15.2** Given a theme is chosen, when the page is reloaded, then the same theme is used
  from the first paint, with no flash of the other theme.
- **AC-15.3** Given either theme, then all text meets WCAG 2.2 AA text contrast (AC-7.6,
  including its known gap for field outlines).

---

## Not implemented

These were considered and left out on purpose (see "Jobs we are not doing" in
[jobs-to-be-done.md](jobs-to-be-done.md)).

### US-8. Lower the monthly payment after a prepayment (recast)

**Status:** Not implemented
**Roles:** Borrower

> As a borrower, I want a prepayment to lower my monthly payment instead of shortening the
> term, so I get more room in my monthly budget.

### US-9. Plan recurring extra payments

**Status:** Not implemented
**Roles:** Borrower

> As a borrower, I want to add the same extra amount every month or every year, so I can see
> the effect of a steady plan.

### US-10. Compare two loan offers

**Status:** Not implemented
**Roles:** Borrower, Loan Officer

> As a borrower, I want to put two offers side by side, so I can pick the cheaper one.

### US-11. Export or print the schedule

**Status:** Not implemented
**Roles:** Loan Officer

> As a loan officer, I want to export the schedule as CSV or print it, so I can give it to a
> customer.

### US-12. Include fees, points, taxes, insurance and PMI

**Status:** Not implemented
**Roles:** Borrower, Loan Officer

> As a borrower, I want the full monthly cost including taxes, insurance and fees, so I know
> what I'll really pay.

### US-13. Support daily-interest loans

**Status:** Not implemented
**Roles:** Borrower

> As an auto loan borrower, I want interest charged daily as my lender does, so the schedule
> matches my statements.
