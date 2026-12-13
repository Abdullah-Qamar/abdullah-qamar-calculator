// US-3 (schedule) and US-4 (prepayment). Test names carry the AC IDs from docs/user-stories.md.
import {
  cents,
  details,
  E1,
  E2,
  E3,
  E5,
  enter,
  expandAll,
  expect,
  field,
  open,
  readSchedule,
  scheduleButton,
  scheduleTable,
  setRole,
  test,
  type ScheduleData,
} from './support';

test.beforeEach(async ({ page }) => open(page));

const COLUMNS = ['Month', 'Date', 'Payment', 'Principal', 'Interest', 'Extra payment', 'Balance'];
// The totals row is ['Total' (spans Month and Date), Payment, Principal, Interest, Extra, ''].
const row = (s: ScheduleData, month: number) =>
  s.months.find((r) => r[0].split(' ')[0] === String(month))!;

/** AC-3.5: on every row, Principal + Interest = Payment and the balance follows. */
function checkRows(s: ScheduleData, loanCents: number) {
  let prev = loanCents;
  for (const r of s.months) {
    const [pay, princ, int, extra, bal] = r.slice(2).map(cents);
    expect(princ + int, `row ${r[0]}`).toBe(pay);
    expect(bal, `row ${r[0]}`).toBe(prev - princ - extra);
    prev = bal;
  }
}

test.describe('US-3 See the month-by-month schedule', () => {
  test('AC-3.1 E1: 30 year rows, 360 payment rows, header, totals, columns', async ({ page }) => {
    await enter(page, E1);
    await scheduleButton(page).click();
    await expandAll(page);
    const s = await readSchedule(page);
    expect(s.header).toEqual(COLUMNS);
    expect(s.years).toHaveLength(30);
    expect(s.months).toHaveLength(360);
    expect(s.total[0]).toBe('Total');
    await expect(page.getByText('360 payments · 30 years')).toBeVisible();
  });

  test('AC-3.2 / AC-3.3 E1 first and last rows', async ({ page }) => {
    await enter(page, E1);
    await scheduleButton(page).click();
    await expandAll(page);
    const s = await readSchedule(page);
    expect(row(s, 1)).toEqual([
      '1',
      'Jan 2027',
      '$1,896.20',
      '$271.20',
      '$1,625.00',
      '$0.00',
      '$299,728.80',
    ]);
    const last = row(s, 360);
    expect(last[1]).toBe('Dec 2056');
    expect(last[2]).toBe('$1,900.91');
    expect(last[3]).toBe('$1,890.67');
    expect(last[4]).toBe('$10.24');
    expect(last[6]).toBe('$0.00');
  });

  for (const [name, input, loan] of [
    ['E1', E1, 30_000_000],
    ['E2', E2, 2_500_000],
    ['E3', E3, 1_000_000],
    ['E5', E5, 100_000],
  ] as const) {
    test(`AC-3.4 / AC-3.5 ${name}: totals match the summary, every row adds up`, async ({
      page,
    }) => {
      await enter(page, input);
      await scheduleButton(page).click();
      await expandAll(page);
      const s = await readSchedule(page);
      const d = await details(page);
      expect(s.total[1]).toBe(d['Total paid'][0]);
      expect(s.total[3]).toBe(d['Total interest'][0]);
      expect(cents(s.total[2])).toBe(loan);
      expect(s.months[s.months.length - 1][6]).toBe('$0.00');
      checkRows(s, loan);
    });
  }

  test('AC-3.5 with a prepayment every row still adds up', async ({ page }) => {
    await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
    await scheduleButton(page).click();
    await expandAll(page);
    checkRows(await readSchedule(page), 30_000_000);
  });

  test('AC-3.6 the schedule scrolls in its own box; header and totals stay visible', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await enter(page, E1);
    await scheduleButton(page).click();
    await expandAll(page);
    const box = page.locator('div[role="region"][aria-label="Payment schedule"]');
    const b = (await box.boundingBox())!;
    expect(b.height).toBeLessThanOrEqual(800 * 0.7 + 1);
    const scrolls = await box.evaluate((el) => el.scrollHeight > el.clientHeight);
    expect(scrolls).toBe(true);
    await box.evaluate((el) => (el.scrollTop = el.scrollHeight / 2));
    const head = (await scheduleTable(page).locator('thead th').first().boundingBox())!;
    const foot = (await scheduleTable(page).locator('tfoot th').first().boundingBox())!;
    expect(head.y).toBeGreaterThanOrEqual(b.y - 1);
    expect(head.y).toBeLessThanOrEqual(b.y + 1);
    expect(foot.y + foot.height).toBeLessThanOrEqual(b.y + b.height + 1);
    expect(foot.y + foot.height).toBeGreaterThanOrEqual(b.y + b.height - 1);
  });

  test('AC-3.7 Borrower: only the prepayment year is open; Expand/Collapse all', async ({
    page,
  }) => {
    await enter(page, E1);
    await scheduleButton(page).click();
    const yearButtons = scheduleTable(page).locator('tbody th button');
    await expect(yearButtons).toHaveCount(30);
    for (const b of await yearButtons.all())
      await expect(b).toHaveAttribute('aria-expanded', 'false');
    expect((await readSchedule(page)).months).toHaveLength(0);

    await page.getByRole('button', { name: 'Expand all' }).click();
    expect((await readSchedule(page)).months).toHaveLength(360);
    await page.getByRole('button', { name: 'Collapse all' }).click();
    expect((await readSchedule(page)).months).toHaveLength(0);

    // A new schedule with a prepayment in month 30 (year 3) opens only year 3.
    await enter(page, { ...E1, prepayAmount: '5000', prepayMonth: '30' });
    await scheduleButton(page).click();
    const open = scheduleTable(page).locator('tbody th button[aria-expanded="true"]');
    await expect(open).toHaveCount(1);
    await expect(open).toContainText('Year 3');
    expect((await readSchedule(page)).months).toHaveLength(12);

    // A single year row toggles.
    await yearButtons.nth(0).click();
    await expect(yearButtons.nth(0)).toHaveAttribute('aria-expanded', 'true');
    expect((await readSchedule(page)).months).toHaveLength(24);
  });

  test('AC-3.7 Loan officer: every year open; defaults reapply on role change', async ({
    page,
  }) => {
    await setRole(page, 'Loan officer');
    await enter(page, { ...E1, prepayAmount: '5000', prepayMonth: '30' });
    await scheduleButton(page).click();
    await expect(page.getByText('345 payments · 29 years')).toBeVisible();
    expect((await readSchedule(page)).months).toHaveLength(345);
    await expect(page.getByRole('button', { name: 'Collapse all' })).toBeVisible();
    await setRole(page, 'Borrower');
    expect((await readSchedule(page)).months).toHaveLength(12);
    await setRole(page, 'Loan officer');
    expect((await readSchedule(page)).months).toHaveLength(345);
  });

  test('AC-3.8 year rows show the date range, sums and end balance', async ({ page }) => {
    await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
    await scheduleButton(page).click();
    await expandAll(page);
    const s = await readSchedule(page);
    expect(s.years[0][1]).toBe('Jan 2027 – Dec 2027');
    expect(s.years[1][1]).toBe('Jan 2028 – Dec 2028');
    for (let y = 0; y < s.years.length; y++) {
      const months = s.months.filter((r) => Math.ceil(Number(r[0].split(' ')[0]) / 12) === y + 1);
      for (const col of [2, 3, 4, 5]) {
        const sum = months.reduce((t, r) => t + cents(r[col]), 0);
        expect(cents(s.years[y][col]), `year ${y + 1} col ${COLUMNS[col]}`).toBe(sum);
      }
      expect(s.years[y][6]).toBe(months[months.length - 1][6]);
    }
  });

  test('AC-3.9 empty state text, and Show schedule disabled until inputs are valid', async ({
    page,
  }) => {
    await expect(
      page.getByText('Enter a valid loan amount, interest rate and term, then show the schedule.'),
    ).toBeVisible();
    await expect(scheduleButton(page)).toBeDisabled();
    await expect(page.getByRole('table', { name: /schedule/i })).toHaveCount(0);
    await enter(page, E1);
    await expect(
      page.getByText(
        'The summary updates as you type. Show the schedule when you want the month-by-month detail.',
      ),
    ).toBeVisible();
    await expect(scheduleButton(page)).toBeEnabled();
    await expect(page.getByRole('table', { name: /schedule/i })).toHaveCount(0);
  });
});

test.describe('US-4 See what one lump-sum prepayment saves', () => {
  test('AC-4.1 E1 + $20,000 in month 12', async ({ page }) => {
    await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
    const d = await details(page);
    expect(d['Interest saved']).toEqual(['$91,624.68']);
    expect(d['Months saved']).toEqual(['58']);
    expect(d['Payoff date']).toEqual(['Dec 2056', 'Feb 2052']);
    expect(d['Number of payments']).toEqual(['360', '302']);
  });

  test('AC-4.2 E2 + $5,000 in month 12', async ({ page }) => {
    await enter(page, { ...E2, prepayAmount: '5000', prepayMonth: '12' });
    const d = await details(page);
    expect(d['Interest saved']).toEqual(['$1,383.88']);
    expect(d['Months saved']).toEqual(['12']);
    expect(d['Payoff date'][1]).toBe('Dec 2030');
  });

  test('AC-4.3 E2 + the maximum $20,672.55 in month 12 pays off in month 12', async ({ page }) => {
    await enter(page, { ...E2, prepayAmount: '20672.55', prepayMonth: '12' });
    await expect(field.prepayAmount(page)).not.toHaveAttribute('aria-invalid');
    await scheduleButton(page).click();
    const d = await details(page);
    expect(d['Months saved']).toEqual(['48']);
    expect(d['Interest saved']).toEqual(['$3,088.91']);
    expect(d['Payoff date'][1]).toBe('Dec 2027');
    await expandAll(page);
    const s = await readSchedule(page);
    expect(s.months).toHaveLength(12);
    expect(s.months[11][0]).toBe('12 (prepayment)');
    expect(s.months[11][6]).toBe('$0.00');
  });

  test('AC-4.4 E1 + $100 in month 355', async ({ page }) => {
    await enter(page, { ...E1, prepayAmount: '100', prepayMonth: '355' });
    const d = await details(page);
    expect(d['Months saved']).toEqual(['0']);
    expect(d['Interest saved']).toEqual(['$2.75']);
  });

  test('AC-4.5 E3 + $1,000 in month 6', async ({ page }) => {
    await enter(page, { ...E3, prepayAmount: '1000', prepayMonth: '6' });
    const d = await details(page);
    expect(d['Interest saved']).toEqual(['$0.00']);
    expect(d['Months saved']).toEqual(['1']);
  });

  test('AC-4.6 the Without column equals the figures before the prepayment', async ({ page }) => {
    await enter(page, E1);
    const before = await details(page);
    await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
    const after = await details(page);
    for (const [k, [v]] of Object.entries(before)) expect(after[k][0], k).toBe(v);
  });

  test('AC-4.7 schedule with the prepayment: caption, badge, extra cell, month label', async ({
    page,
  }) => {
    await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
    await scheduleButton(page).click();
    await expect(
      page.getByRole('table', { name: 'Schedule with a $20,000.00 prepayment in month 12' }),
    ).toBeVisible();
    const badges = scheduleTable(page).locator('tbody th button', { hasText: 'Prepayment' });
    await expect(badges).toHaveCount(1);
    await expect(badges).toContainText('Year 1');
    await expandAll(page);
    const s = await readSchedule(page);
    expect(s.months).toHaveLength(302);
    const r = s.months[11];
    expect(r[0]).toBe('12 (prepayment)');
    expect(r[5]).toBe('$20,000.00');
  });

  test('AC-4.8 totals with a prepayment', async ({ page }) => {
    await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
    await scheduleButton(page).click();
    await expandAll(page);
    const s = await readSchedule(page);
    const d = await details(page);
    expect(s.total[1]).toBe(d['Total paid'][1]);
    expect(cents(s.total[2]) + cents(s.total[4])).toBe(30_000_000);
    expect(s.months[s.months.length - 1][6]).toBe('$0.00');
    // Payment columns hold the regular payment only.
    expect(s.months[11][2]).toBe('$1,896.20');
    expect(s.years[0][2]).toBe('$22,754.40'); // 12 × $1,896.20
    expect(s.years[0][5]).toBe('$20,000.00');
  });

  test('AC-4.9 empty prepayment fields: one column, no error, "Payment schedule"', async ({
    page,
  }) => {
    await enter(page, E1);
    await scheduleButton(page).click();
    const d = await details(page);
    expect(d['Monthly payment']).toHaveLength(1);
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0);
    await expect(page.getByRole('table', { name: 'Payment schedule' })).toBeVisible();
  });

  test('AC-4.10 a 1-month loan disables the prepayment fields and shows M20', async ({ page }) => {
    await enter(page, E5);
    await expect(field.prepayAmount(page)).toBeDisabled();
    await expect(field.prepayMonth(page)).toBeDisabled();
    await expect(page.getByText("Prepayment isn't available for a 1-month loan.")).toBeVisible();
  });
});
