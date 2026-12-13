# Jobs to be done

Each job is written as "When [situation], I want to [motivation], so I can [outcome]." Each one
lists the role it belongs to, how we know the app did the job, and the user stories that
deliver it (see [user-stories.md](user-stories.md)).

## J1. Check that a payment is affordable

**Role:** Borrower

> When I'm considering a loan, I want to see the monthly payment for a given amount, rate and
> term, so I can tell whether it fits my budget before I talk to a lender.

**Done when:** the monthly payment appears as soon as the three inputs are valid, without
pressing a button.

**Stories:** US-1, US-6

## J2. Understand the true cost of a loan

**Role:** Borrower

> When I compare loan terms, I want to see the total interest and the total I'll pay, so I can
> see what a longer term or a higher rate really costs.

**Done when:** total interest, total paid and the payoff date are shown next to the monthly
payment, and they update as I change the term or rate.

**Stories:** US-2, US-6

## J3. Decide whether a lump-sum prepayment is worth it

**Role:** Borrower

> When I have extra money (a bonus or a tax refund), I want to see how much a one-time
> prepayment would save and how much sooner I'd be debt-free, so I can decide whether to put
> it toward the loan.

**Done when:** after I enter an amount and a month, I can see the interest saved, the months
saved and the new payoff date. Moving the prepayment to a different month shows how timing
changes the savings.

**Stories:** US-4, US-6

## J4. Quote a loan with exact figures

**Role:** Loan Officer

> When a customer asks for a quote, I want exact figures to the cent and a payoff date based on
> the real first payment month, so I can give numbers I can stand behind.

**Done when:** every amount is shown in dollars and cents, the final payment is shown
separately when rounding changed it, and the payoff date follows from the first payment month
I chose.

**Stories:** US-1, US-2

## J5. Walk a customer through the schedule

**Role:** Loan Officer

> When a customer asks where their money goes, I want a month-by-month schedule that splits
> each payment into principal and interest, so I can explain it line by line.

**Done when:** the schedule lists every payment with its date, principal, interest, any extra
payment and the remaining balance. Its totals row matches the summary exactly, and the balance
ends at $0.00.

**Stories:** US-3

## J6. Answer "what if" questions during a conversation

**Role:** Loan Officer, Borrower

> When the conversation changes the numbers ("what if we did 15 years?" or "what if I put
> $10,000 down in year two?"), I want to change one input and see everything update, so the
> conversation doesn't stall.

**Done when:** editing any input updates the summary (with and without the prepayment) without
pressing a button. A schedule already on screen is marked out of date until **Update schedule**
is pressed, so it never changes while I type. If the edit makes an input invalid, the old
summary disappears instead of staying on screen.

**Stories:** US-6, US-5

## J7. Recover from a mistake

**Role:** Borrower, Loan Officer

> When I mistype a value, I want to be told exactly what's wrong and what's allowed, so I can
> fix it without guessing.

**Done when:** each invalid field shows a message that names the allowed range or format.
The app never shows NaN, Infinity or a blank result in place of an error.

**Stories:** US-5

## J8. Use the calculator by keyboard, on a screen reader or on a phone

**Role:** Borrower, Loan Officer

> When I can't or don't use a mouse, or I'm on my phone, I want the calculator to work the same
> way, so I get the same answer as anyone else.

**Done when:** every input can be reached and filled in by keyboard, errors are read out with
their fields, and the page works at phone width without the whole page scrolling sideways.

**Stories:** US-7

## Jobs we are not doing

These were considered and left out on purpose. They appear as Not implemented stories.

- Lowering the monthly payment after a prepayment (a recast), instead of shortening the term.
- Planning recurring extra payments (for example $200 every month).
- Comparing two loan offers side by side.
- Exporting or printing the schedule.
- Including fees, points, taxes, insurance or PMI in the cost.
