# Loan Payment & Prepayment Calculator: working agreement

Take-home assignment (KnowledgeCity): a calculator web app built with an AI coding tool.
Brief: a US-dollar loan calculator for two roles, **Borrower** and **Loan Officer**.
It covers monthly payment, a summary, a month-by-month amortization table, and one lump-sum
prepayment that shortens the term. Scope is refined during design iterations, and the product
docs in `docs/` are the source of truth for scope.

Stack: Vite + React + TypeScript (TS pinned to 6.0.x because typescript-eslint does not support
TS 7 yet), ESLint (flat config) + Prettier. Tests: Vitest (unit) + Playwright (E2E).
Runs locally only, with no paid accounts, API keys or cloud services.

## Branches and sessions

| Session             | Branch / folder                  | Owns                                                             |
| ------------------- | -------------------------------- | ---------------------------------------------------------------- |
| 1. Design (sandbox) | `design/sandbox` (own worktree)  | UI and UX iterations, `src/` UI, product docs content in `docs/` |
| 2. Testing (gate)   | `main` in the main checkout      | Vitest + Playwright setup and tests, merging into `main`         |
| 3. Quality          | `quality/cleanup` (own worktree) | Code cleanliness, comments, README, docs consistency             |

- **`main` only ever receives code that passed the gate.** Only the Testing session merges into it.
- Design and Quality never merge into `main` themselves. They hand off to Testing.
- After every merge into `main`, the Design and Quality branches rebase or merge from `main`
  before their next handoff.
- Remote: `origin` is the public GitHub repo
  https://github.com/Abdullah-Qamar/abdullah-qamar-calculator. Only `main` is pushed, and
  only when the user asks. Session branches (`claude/*`, `gate/*`) stay local.

## Handoff: Design → Testing

1. The user approves a design in the Design session. Never hand off a design the user has not approved.
2. The Design session commits it on `design/sandbox` and sends the Testing session a handoff
   message containing: the commit SHA, what changed, and which user stories and acceptance
   criteria it is meant to satisfy.
3. **The Testing session, on every handoff, first runs on the handed-off code:**
   ```bash
   npm run format        # Prettier, writes fixes
   npm run lint          # ESLint, zero warnings allowed
   ```
   It then runs `npm run typecheck`, unit tests and E2E tests, and checks each acceptance criterion.
4. If everything passes, Testing merges into `main` (with `--no-ff`, so each handoff is visible
   in history) and tells Design and Quality the new `main` SHA.
   If anything fails, Testing reports the exact failures back to Design and does not merge.

Quality's changes go through the same gate: Quality hands off to Testing, and Testing runs
format, lint and the tests, then merges.

## Scripts

- `npm run dev`: start the app
- `npm run lint` / `npm run lint:fix`: ESLint (CI-style, `--max-warnings=0`)
- `npm run format` / `npm run format:check`: Prettier
- `npm run typecheck`: `tsc -b`
- `npm run check`: format check + lint + typecheck (read-only, safe to run anytime)

## Rules for every session

- Money is computed in cents and rounded per month. The final payment absorbs leftover
  cents so the balance ends at exactly $0.00. Never show NaN, Infinity or a crash. Invalid
  input shows a clear inline message.
- Keep calculation logic pure and UI-free (e.g. `src/lib/`), so it can be unit-tested.
- Docs must describe what is actually built. A story is marked **Implemented** only after its
  acceptance criteria pass in the running app. Otherwise it is marked **Not implemented**.
- Any code the user edits by hand must be listed in the README.
- Transcripts: the assignment requires the raw transcript of every session. The user exports
  each one with `/export` into `transcripts/` and changes nothing except removing secrets.
