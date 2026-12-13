// Shared E2E fixtures and helpers. Acceptance criteria (AC-x.y) are in docs/user-stories.md.
import { test as base, expect, type Locator, type Page } from '@playwright/test';

export { expect };

/**
 * Every test fails if the browser logs an error or the page shows "NaN", "Infinity" or
 * "undefined" (AC-5.7).
 */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      await use();
      if (!page.isClosed()) {
        const text = await page.locator('body').innerText();
        expect(text, 'AC-5.7 page text').not.toMatch(/NaN|Infinity|undefined/);
      }
      expect(errors, 'AC-5.7 console errors').toEqual([]);
    },
    { auto: true },
  ],
});

export interface LoanInput {
  amount?: string;
  apr?: string;
  term?: string;
  unit?: 'years' | 'months';
  /** First payment month, 0 = January. */
  startMonth?: number;
  startYear?: number;
  prepayAmount?: string;
  prepayMonth?: string;
}

export const E1: LoanInput = { amount: '300000', apr: '6.5', term: '30' };
export const E2: LoanInput = { amount: '25000', apr: '7', term: '60', unit: 'months' };
export const E3: LoanInput = { amount: '10000', apr: '0', term: '12', unit: 'months' };
export const E4: LoanInput = { amount: '1000', apr: '10', term: '30' };
export const E5: LoanInput = { amount: '1000', apr: '12', term: '1', unit: 'months' };

export const field = {
  amount: (p: Page) => p.getByLabel('Loan amount'),
  apr: (p: Page) => p.getByLabel('Interest rate (APR)'),
  term: (p: Page) => p.getByRole('textbox', { name: /^Loan term/ }),
  unit: (p: Page) => p.getByRole('button', { name: /switch to (months|years)/ }),
  startMonth: (p: Page) => p.getByLabel('First payment month'),
  startYear: (p: Page) => p.getByLabel('First payment year'),
  prepayAmount: (p: Page) => p.getByLabel('Prepayment amount'),
  prepayMonth: (p: Page) => p.getByLabel('Paid with payment number'),
};

/** Opens the app with storage cleared, so every test starts as a first visit. */
export async function open(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(field.amount(page)).toBeVisible();
}

/** Fills the given inputs (each followed by Tab, as a user would) and sets Jan 2027 by default. */
export async function enter(page: Page, input: LoanInput) {
  await field.startMonth(page).selectOption(String(input.startMonth ?? 0));
  await field.startYear(page).selectOption(String(input.startYear ?? 2027));
  const fill = async (loc: Locator, v?: string) => {
    if (v === undefined) return;
    await loc.fill(v);
    await loc.blur();
  };
  await fill(field.amount(page), input.amount);
  await fill(field.apr(page), input.apr);
  await fill(field.term(page), input.term);
  if (input.unit) await setUnit(page, input.unit);
  await fill(field.prepayAmount(page), input.prepayAmount);
  await fill(field.prepayMonth(page), input.prepayMonth);
}

export async function setUnit(page: Page, unit: 'years' | 'months') {
  const btn = field.unit(page);
  const current = (await btn.getAttribute('aria-label'))!.startsWith('Years') ? 'years' : 'months';
  if (current !== unit) await btn.click();
}

export const bar = (p: Page) => p.getByRole('region', { name: 'Loan summary' });

/** The value shown under a label in the summary bar. */
export function barFigure(p: Page, label: string) {
  return bar(p)
    .locator('dl > div')
    .filter({ has: p.locator('dt', { hasText: new RegExp(`^${label}$`) }) })
    .locator('dd');
}

export const detailsButton = (p: Page) => bar(p).getByRole('button', { name: /details/i });
export const detailsTable = (p: Page) => p.getByRole('table', { name: 'Loan summary' });

/** Opens the details table and returns its figures: { label: [without, with?] }. */
export async function details(p: Page): Promise<Record<string, string[]>> {
  if ((await detailsButton(p).getAttribute('aria-expanded')) !== 'true') {
    await detailsButton(p).click();
  }
  const rows = detailsTable(p).locator('tbody tr');
  await expect(rows.first()).toBeVisible();
  const out: Record<string, string[]> = {};
  for (const row of await rows.all()) {
    const label = (await row.locator('th').innerText()).trim();
    out[label] = (await row.locator('td').allInnerTexts()).map((t) => t.trim());
  }
  return out;
}

export const scheduleButton = (p: Page) =>
  p.getByRole('button', { name: /^(Show|Update) schedule$/ });
export const scheduleTable = (p: Page) =>
  p.getByRole('table', { name: /^(Payment schedule|Schedule with)/ });

export interface ScheduleData {
  header: string[];
  years: string[][];
  months: string[][];
  total: string[];
}

/** Reads every visible row of the schedule table as cell texts. */
export async function readSchedule(p: Page): Promise<ScheduleData> {
  return scheduleTable(p).evaluate((table: HTMLTableElement) => {
    const cells = (tr: Element) =>
      Array.from(tr.children).map((c) => (c as HTMLElement).innerText.trim());
    const years: string[][] = [];
    const months: string[][] = [];
    for (const tbody of Array.from(table.tBodies)) {
      for (const tr of Array.from(tbody.rows)) {
        (tr.firstElementChild?.tagName === 'TH' ? years : months).push(cells(tr));
      }
    }
    return {
      header: cells(table.tHead!.rows[0]),
      years,
      months,
      total: cells(table.tFoot!.rows[0]),
    };
  });
}

export async function expandAll(p: Page) {
  const btn = p.getByRole('button', { name: 'Expand all' });
  if (await btn.isVisible()) await btn.click();
  await expect(p.getByRole('button', { name: 'Collapse all' })).toBeVisible();
}

/** "$1,896.20" -> 189620 */
export function cents(text: string): number {
  const m = /^(-?)\$([\d,]+)\.(\d\d)$/.exec(text.trim());
  if (!m) throw new Error(`Not a money value: "${text}"`);
  const v = Number(m[2].replace(/,/g, '')) * 100 + Number(m[3]);
  return m[1] ? -v : v;
}

export async function setRole(p: Page, role: 'Borrower' | 'Loan officer') {
  await p.getByRole('radiogroup', { name: 'I am a' }).getByRole('radio', { name: role }).click();
}

export const errorFor = (loc: Locator) =>
  loc.evaluate((el) => {
    const ids = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    return ids
      .map((id) => document.getElementById(id))
      .filter((n): n is HTMLElement => !!n && n.id.endsWith('-error'))
      .map((n) => n.innerText.trim())
      .join(' ');
  });
