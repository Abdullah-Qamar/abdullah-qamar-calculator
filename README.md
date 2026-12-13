# Loan Payment & Prepayment Calculator

A web app that estimates the monthly payment on a fixed-rate loan in US dollars, shows a
month-by-month amortization schedule, and shows what one lump-sum prepayment would save in
interest and months.

It is built for two roles (see [docs/app-roles.md](docs/app-roles.md)):

- **Borrower**: checks whether a payment fits their budget, sees the total cost of the loan, and
  decides whether a prepayment is worth it.
- **Loan Officer**: quotes exact figures to the cent and walks a customer through the schedule
  line by line.

The app runs entirely in the browser. It has no login and no backend. The only things it saves
are the chosen role and theme, in the browser's local storage. Loan figures are never stored.

### What's on the screen

- **Top bar:** a role switch ("I am a: Borrower / Loan officer") and a theme menu (Light, Dark
  or System). The role changes the wording and which figures come first. It never changes a
  calculated figure.
- **Your loan:** loan amount, interest rate (APR), term (with a Years/Months toggle) and first
  payment month. Fields start empty, with example values as placeholders.
- **One-time prepayment (optional):** an amount and the payment number it is paid with.
- **Summary bar:** fixed to the bottom of the screen. It updates as you type, with no Calculate
  button. **Details** opens the full summary, with and without the prepayment side by side,
  plus the interest saved and months saved.
- **Payment schedule:** built when you press **Show schedule**, grouped by loan year, with a
  totals row. If you change the inputs afterwards, it is marked out of date until you press
  **Update schedule**. It never changes while you type.

Invalid input shows a message under the field when you leave it.

## Prerequisites

- **Node.js 20.19 or later** (on Node 22, use 22.13 or later). Vite 8 and ESLint 10 require
  these versions. Developed and checked on Node 24.15.
- npm (ships with Node.js).

No paid accounts, API keys or cloud services are needed.

## Install and run

```bash
npm install
npm run dev
```

Then open the URL Vite prints (by default <http://localhost:5173>).

To build and serve a production bundle instead:

```bash
npm run build
npm run preview
```

## Code quality checks

| Command                | What it does                                                     |
| ---------------------- | ---------------------------------------------------------------- |
| `npm run check`        | Format check + lint + typecheck. Read-only, safe to run anytime. |
| `npm run lint`         | ESLint (flat config), fails on any warning (`--max-warnings=0`). |
| `npm run lint:fix`     | ESLint with automatic fixes.                                     |
| `npm run format`       | Prettier, rewrites files in place.                               |
| `npm run format:check` | Prettier, reports unformatted files without changing them.       |
| `npm run typecheck`    | TypeScript project build check (`tsc -b`).                       |

## Run the tests

End-to-end tests need a browser. Install Playwright's Chromium once:

```bash
npx playwright install chromium
```

If that download is blocked, the tests fall back to a locally installed Google Chrome.

Then run:

| Command                   | What it runs                                                       |
| ------------------------- | ------------------------------------------------------------------ |
| `npm test`                | Unit tests, then end-to-end tests                                  |
| `npm run test:unit`       | Vitest unit tests (jsdom), files matching `src/**/*.test.{ts,tsx}` |
| `npm run test:unit:watch` | Vitest in watch mode                                               |
| `npm run test:e2e`        | Playwright end-to-end tests in `e2e/` (Chromium)                   |

`npm run test:e2e` starts its own dev server on port 5199. **Stop `npm run dev` first if it is
running in the same folder:** Vite 8 allows only one dev server per project folder, so the test
server would fail to start. To use a different port, set `E2E_PORT` (for example
`E2E_PORT=5300 npm run test:e2e`). The HTML report is written to `playwright-report/`.

**Tracing a story to its tests.** Every unit and E2E test name contains the ID of the
acceptance criterion it covers, for example `AC-4.3`. Search the test files for an ID to find
its tests. The E2E specs are grouped by story:

| Spec file                                      | Stories                                     |
| ---------------------------------------------- | ------------------------------------------- |
| `e2e/us01-us02-payment-summary.spec.ts`        | US-1 monthly payment, US-2 summary          |
| `e2e/us03-us04-schedule-prepayment.spec.ts`    | US-3 schedule, US-4 prepayment              |
| `e2e/us05-us06-validation-editing.spec.ts`     | US-5 error messages, US-6 live editing      |
| `e2e/us07-us14-us15-access-role-theme.spec.ts` | US-7 accessibility, US-14 role, US-15 theme |
| `e2e/smoke.spec.ts`                            | The app loads without console errors        |

Unit tests sit next to the code they test, mostly in `src/lib/` (calculation rules, parsing
and messages, year grouping, stored preferences), plus a render smoke test in
`src/App.test.tsx`. A shared fixture in `e2e/support.ts` fails any
E2E test whose page logs a browser console error or shows "NaN", "Infinity" or "undefined"
(AC-5.7). Text contrast is checked with axe (`@axe-core/playwright`) in both themes.

## Project layout

```text
README.md                 This file
src/
  App.tsx                 The page: form state, validation display, role and layout
  lib/                    Pure, UI-free logic, unit-tested
    amortization.ts       Monthly payment, schedule, prepayment (rules R1–R9), in whole cents
    calculator.ts         Parses form text, returns field errors (M1–M20) or a result
    money.ts              Exact half-up cent rounding and US-dollar formatting
    yearGroups.ts         Groups schedule rows into loan years with subtotals
    role.ts, theme.ts     Stored role and theme preferences
  components/             UI: summary bar, schedule, text field, role switch, theme menu
    ui/                   Small shadcn/ui-style primitives (button, input, tooltip, …)
  hooks/useTheme.ts       Applies the light/dark theme and follows the OS setting
e2e/                      Playwright end-to-end tests, one spec per group of stories
docs/app-roles.md         Who the app is for and what each role needs
docs/jobs-to-be-done.md   The jobs the app does, and the ones it doesn't
docs/user-stories.md      User stories, acceptance criteria, calculation and input rules
transcripts/              Raw transcripts of the AI coding sessions
```

## Stack

- Vite 8 + React 19 + TypeScript 6.0 (pinned to 6.0.x because typescript-eslint does not
  support TypeScript 7 yet)
- Tailwind CSS 4, Radix UI primitives in the shadcn/ui style, lucide-react icons, Inter font
  (bundled with `@fontsource-variable/inter`, so nothing loads from the internet)
- ESLint 10 (flat config) + Prettier 3
- Tests: Vitest + Testing Library (unit), Playwright + axe-core (end-to-end)

## Status of user stories

The status of each story is kept in [docs/user-stories.md](docs/user-stories.md). A story is
marked **Implemented** only when every acceptance criterion passes in the running app and has
an automated test.

- **Implemented:** US-1 monthly payment, US-2 summary, US-3 schedule, US-4 prepayment, US-5
  error messages, US-6 live editing, US-7 keyboard, screen reader and phone, US-14 role switch,
  US-15 light and dark theme.
- **Not implemented** (left out on purpose): US-8 recast, US-9 recurring extra payments, US-10
  comparing two offers, US-11 export or print, US-12 fees, taxes, insurance and PMI, US-13
  daily-interest loans.

**Known gap:** text field and dropdown outlines are deliberately faint (about 1.3:1), below the
WCAG 1.4.11 non-text contrast target of 3:1. The product owner accepted this. All text meets
WCAG AA contrast, and every field has a visible label and a focus ring. See AC-7.6.

## How this was built

**AI tool:** Claude Code (desktop app), model **Claude Opus 5.5**.

The work ran in five Claude Code sessions. Their workflow is described in [CLAUDE.md](CLAUDE.md).

| Transcript folder                          | What the session did                                                                                                                                            |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `transcripts/session-01-scoping-and-setup` | Read the requirements, asked the scope questions, set up the repository with ESLint and Prettier, and started the other sessions.                               |
| `transcripts/session-02-domain-and-scope`  | Researched the loan domain and wrote the product docs: roles, jobs to be done and user stories.                                                                 |
| `transcripts/session-03-design-sandbox`    | Built the calculation library and the UI over several design iterations on its own branch, and kept `docs/` in step. Only approved designs went to Testing.     |
| `transcripts/session-04-testing-gate`      | Set up Vitest and Playwright, wrote the acceptance-criteria tests, and ran format, lint, typecheck and the tests on every handoff. It alone merged into `main`. |
| `transcripts/session-05-quality`           | Wrote this README and reviewed each new `main` for clarity, dead code, comments on the calculation logic, and consistency between code, `docs/` and README.     |

Each folder holds the unmodified export from Claude Code's session Export, unzipped: the main
transcript (`transcript.jsonl`), the subagent transcripts (`*.jsonl`) and the session
metadata. Nothing was changed except that secrets would have been removed, and a scan found none.

### Code changed by hand

None. All code and docs were written by Claude Code. No files were edited by hand.

## Assumptions

- **Currency:** US dollars only, displayed as `$1,896.20` (comma separators, 2 decimals).
- **Loan type:** fixed-rate, fully amortizing, monthly payments. Interest is charged monthly at
  APR ÷ 12, as for standard US mortgages. Daily-interest loans are not supported.
- **Money in cents:** all amounts are calculated in whole cents, rounded half-up each month. The
  final payment absorbs leftover cents so the balance ends at exactly $0.00.
- **0% APR:** the monthly payment is the loan amount divided by the number of months.
- **Prepayment:** one lump sum, applied after that month's regular payment. It shortens the
  term; the monthly payment stays the same (no recast).
- **Not included:** taxes, insurance, PMI, fees, points and prepayment penalties. Results are
  estimates, not a binding quote.
- **Input ranges:** loan amount $1,000 to $100,000,000; APR 0% to 36% (up to 3 decimals); term
  1 to 30 years or 1 to 360 months. Full rules are in
  [docs/user-stories.md](docs/user-stories.md).
- **First payment month:** chosen from Jan 2026 to Dec 2060 and defaults to the month after
  today. The payoff date and schedule dates follow from it. It does not change any amount.
- **Prepayment month** is a payment number (1 to term − 1), not a calendar month. The most you
  can prepay is the balance left after that month's regular payment.
- **Rounding step-down:** if the rounded payment would pay the loan off a month early, it is
  lowered by one cent so the schedule has exactly as many payments as the term (rule R4 in
  [docs/user-stories.md](docs/user-stories.md)).
