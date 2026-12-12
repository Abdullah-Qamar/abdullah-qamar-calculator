# Loan Payment & Prepayment Calculator

A web app that estimates the monthly payment on a fixed-rate loan in US dollars, shows a
month-by-month amortization schedule, and shows what one lump-sum prepayment would save in
interest and months.

It is built for two roles (see [docs/app-roles.md](docs/app-roles.md)):

- **Borrower**: checks whether a payment fits their budget, sees the total cost of the loan, and
  decides whether a prepayment is worth it.
- **Loan Officer**: quotes exact figures to the cent and walks a customer through the schedule
  line by line.

The app runs entirely in the browser. It has no login, no backend, and stores no data.

> **TODO (after the design is approved):** add a short description of the screen (inputs,
> summary, schedule) and, optionally, a screenshot.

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

`npm run test:e2e` starts its own dev server on port 5199, so you don't need to run
`npm run dev` first. To use a different port, set `E2E_PORT` (for example
`E2E_PORT=5300 npm run test:e2e`). The HTML report is written to `playwright-report/`.

> **TODO (when story tests land):** say how each test names the acceptance criterion it covers
> (for example `AC-1.2`), so a reviewer can trace a story to its tests.

## Project layout

```text
README.md                 This file
src/                      Application source (React + TypeScript) and unit tests (*.test.tsx)
e2e/                      Playwright end-to-end tests
docs/app-roles.md         Who the app is for and what each role needs
docs/jobs-to-be-done.md   The jobs the app does, and the ones it doesn't
docs/user-stories.md      User stories, acceptance criteria, calculation and input rules
transcripts/              Raw transcripts of the AI coding sessions
```

> **TODO (after the design is approved):** list the main folders inside `src/` (for example the
> pure calculation module in `src/lib/` and the UI components).

## Stack

- Vite 8 + React 19 + TypeScript 6.0 (pinned to 6.0.x because typescript-eslint does not
  support TypeScript 7 yet)
- ESLint 10 (flat config) + Prettier 3
- Tests: Vitest (unit) and Playwright (end-to-end)

## Status of user stories

The status of each story is kept in [docs/user-stories.md](docs/user-stories.md). A story is
marked **Implemented** only when every acceptance criterion passes in the running app and has
an automated test.

> **TODO (at delivery):** a one-line summary of which stories are Implemented and which are Not
> implemented, copied from `docs/user-stories.md`.

## How this was built

- **AI tool:** Claude Code (desktop app), model **Claude Opus 5.5**.
- The work was split across three Claude Code sessions: Design (UI and product docs), Testing
  (test setup and the gate that merges into `main`), and Quality (code cleanliness, comments,
  README and docs consistency). The workflow is described in [CLAUDE.md](CLAUDE.md).
- The raw transcript of every session is in [transcripts/](transcripts/).

### Code changed by hand

> **TODO (at delivery):** list every file the user edited by hand, or state "None".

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

> **TODO (after the design is approved):** confirm these match the built app and add any
> assumption made during design.
