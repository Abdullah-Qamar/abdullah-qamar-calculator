// US-1 (monthly payment) and US-2 (summary). Test names carry the AC IDs from docs/user-stories.md.
import {
  bar,
  barFigure,
  details,
  detailsButton,
  detailsTable,
  E1,
  E2,
  E3,
  E4,
  E5,
  enter,
  expect,
  field,
  open,
  setRole,
  setUnit,
  test,
} from './support';

test.beforeEach(async ({ page }) => open(page));

test.describe('US-1 Calculate the monthly payment', () => {
  test('AC-1.1 E1 shows $1,896.20', async ({ page }) => {
    await enter(page, E1);
    await expect(barFigure(page, 'Monthly payment')).toHaveText('$1,896.20');
  });

  test('AC-1.2 E2 (60 months) shows $495.03', async ({ page }) => {
    await enter(page, E2);
    await expect(field.unit(page)).toHaveAccessibleName('Months, switch to years');
    await expect(barFigure(page, 'Monthly payment')).toHaveText('$495.03');
  });

  test('AC-1.3 E3 shows $833.33', async ({ page }) => {
    await enter(page, E3);
    await expect(barFigure(page, 'Monthly payment')).toHaveText('$833.33');
  });

  test('AC-1.4 E4 shows $8.77 and a final payment of $22.61', async ({ page }) => {
    await enter(page, E4);
    await expect(barFigure(page, 'Monthly payment')).toHaveText('$8.77');
    const d = await details(page);
    expect(d['Monthly payment']).toEqual(['$8.77']);
    expect(d['Final payment']).toEqual(['$22.61']);
  });

  for (const amount of ['$300,000', '300,000.00', '  300000  ']) {
    test(`AC-1.5 loan amount "${amount}" gives $1,896.20`, async ({ page }) => {
      await enter(page, { ...E1, amount });
      await expect(barFigure(page, 'Monthly payment')).toHaveText('$1,896.20');
    });
  }

  test('AC-1.6 APR "6.5%" gives $1,896.20', async ({ page }) => {
    await enter(page, { ...E1, apr: '6.5%' });
    await expect(barFigure(page, 'Monthly payment')).toHaveText('$1,896.20');
  });

  test('AC-1.7 APR 6.125 (3 decimals) is accepted', async ({ page }) => {
    await enter(page, { ...E1, apr: '6.125' });
    await expect(field.apr(page)).not.toHaveAttribute('aria-invalid');
    await expect(barFigure(page, 'Monthly payment')).toHaveText(/^\$1,\d{3}\.\d\d$/);
  });

  test('AC-1.8 on load: inputs empty, no errors, M0 shown', async ({ page }) => {
    for (const f of [field.amount, field.apr, field.term, field.prepayAmount, field.prepayMonth]) {
      await expect(f(page)).toHaveValue('');
    }
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0);
    await expect(bar(page)).toHaveText('Your monthly payment and totals will appear here.');
  });

  test('AC-1.9 amounts are rewritten with commas when the field is left', async ({ page }) => {
    const cases: [string, string][] = [
      ['300000', '300,000'],
      ['$300000', '300,000'],
      ['1234.5', '1,234.50'],
      ['20000.00', '20,000'],
      ['abc', 'abc'],
      ['1.234', '1.234'],
      ['-5000', '-5000'],
    ];
    for (const [typed, shown] of cases) {
      for (const f of [field.amount(page), field.prepayAmount(page)]) {
        await f.fill(typed);
        await f.blur();
        await expect(f, typed).toHaveValue(shown);
      }
    }
    // Rewriting doesn't change validity or results.
    await enter(page, { ...E1, amount: '$300000' });
    await expect(field.amount(page)).toHaveValue('300,000');
    await expect(barFigure(page, 'Monthly payment')).toHaveText('$1,896.20');
  });
});

test.describe('US-2 See a loan summary', () => {
  test('AC-2.1 E1 summary', async ({ page }) => {
    await enter(page, E1);
    expect(await details(page)).toMatchObject({
      'Monthly payment': ['$1,896.20'],
      'Final payment': ['$1,900.91'],
      'Total interest': ['$382,636.71'],
      'Total paid': ['$682,636.71'],
      'Number of payments': ['360'],
      'Payoff date': ['Dec 2056'],
    });
  });

  test('AC-2.2 E2 summary', async ({ page }) => {
    await enter(page, E2);
    expect(await details(page)).toMatchObject({
      'Monthly payment': ['$495.03'],
      'Final payment': ['$495.05'],
      'Total interest': ['$4,701.82'],
      'Total paid': ['$29,701.82'],
      'Number of payments': ['60'],
      'Payoff date': ['Dec 2031'],
    });
  });

  test('AC-2.3 E3 summary', async ({ page }) => {
    await enter(page, E3);
    expect(await details(page)).toMatchObject({
      'Total interest': ['$0.00'],
      'Total paid': ['$10,000.00'],
      'Final payment': ['$833.37'],
    });
  });

  test('AC-2.4 E5 summary', async ({ page }) => {
    await enter(page, E5);
    expect(await details(page)).toMatchObject({
      'Monthly payment': ['$1,010.00'],
      'Final payment': ['$1,010.00'],
      'Total interest': ['$10.00'],
      'Number of payments': ['1'],
      'Payoff date': ['Jan 2027'],
    });
  });

  test('AC-2.5 first payment Jun 2030 moves only the payoff date', async ({ page }) => {
    await enter(page, E1);
    const before = await details(page);
    await field.startMonth(page).selectOption('5');
    await field.startYear(page).selectOption('2030');
    const after = await details(page);
    expect(after['Payoff date']).toEqual(['May 2060']);
    expect({ ...after, 'Payoff date': null }).toEqual({ ...before, 'Payoff date': null });
  });

  test('AC-2.6 total paid = loan amount + total interest', async ({ page }) => {
    for (const [input, loan] of [
      [E1, 30_000_000],
      [E2, 2_500_000],
      [E4, 100_000],
    ] as const) {
      await enter(page, input);
      const d = await details(page);
      const c = (s: string) => Number(s.replace(/[$,.]/g, ''));
      expect(c(d['Total paid'][0])).toBe(loan + c(d['Total interest'][0]));
    }
  });

  test('AC-2.7 without a prepayment the details table has one column of six figures', async ({
    page,
  }) => {
    await enter(page, E1);
    const d = await details(page);
    expect(Object.keys(d)).toEqual([
      'Monthly payment',
      'Final payment',
      'Total interest',
      'Total paid',
      'Number of payments',
      'Payoff date',
    ]);
    for (const v of Object.values(d)) expect(v).toHaveLength(1);
  });

  test('AC-2.8 with a prepayment: two columns plus Interest saved and Months saved', async ({
    page,
  }) => {
    await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
    await details(page);
    await expect(detailsTable(page).locator('thead th')).toHaveText([
      'Without prepayment',
      'With prepayment',
    ]);
    const d = await details(page);
    expect(Object.keys(d)).toEqual([
      'Monthly payment',
      'Final payment',
      'Total interest',
      'Total paid',
      'Number of payments',
      'Payoff date',
      'Interest saved',
      'Months saved',
    ]);
    for (const k of Object.keys(d).slice(0, 6)) expect(d[k]).toHaveLength(2);
    expect(d['Monthly payment'][0]).toBe(d['Monthly payment'][1]);
  });

  test('AC-2.9 year dropdown lists 2026–2060; default is the month after today', async ({
    page,
  }) => {
    const years = await field.startYear(page).locator('option').allInnerTexts();
    expect(years).toEqual(Array.from({ length: 35 }, (_, i) => String(2026 + i)));
    for (const [today, month, year] of [
      ['2026-12-13T12:00:00', 'Jan', '2027'],
      ['2026-05-31T12:00:00', 'Jun', '2026'],
    ] as const) {
      await page.clock.setFixedTime(new Date(today));
      await page.reload();
      await expect(field.startMonth(page).locator('option:checked')).toHaveText(month);
      await expect(field.startYear(page).locator('option:checked')).toHaveText(year);
    }
  });

  test.describe('AC-2.10 bar figures per role', () => {
    const withPrepay = { ...E1, prepayAmount: '20000', prepayMonth: '12' };
    const labels = (page: import('@playwright/test').Page) =>
      bar(page).locator('dl > div:visible > dt').allInnerTexts();

    test('Borrower, wide and narrow', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await enter(page, E1);
      expect(await labels(page)).toEqual(['Monthly payment', 'Total interest', 'Payoff']);
      await enter(page, withPrepay);
      expect(await labels(page)).toEqual([
        'Monthly payment',
        'Total interest',
        'Payoff',
        'You save',
      ]);
      await expect(barFigure(page, 'Monthly payment')).toHaveText('$1,896.20');
      await expect(barFigure(page, 'Payoff')).toHaveText('Feb 2052');
      await expect(barFigure(page, 'You save')).toContainText('$91,624.68');
      await expect(barFigure(page, 'You save')).toContainText('58 mo sooner');
      const d = await details(page);
      await expect(barFigure(page, 'Total interest')).toHaveText(d['Total interest'][1]);
      await page.setViewportSize({ width: 375, height: 800 });
      expect(await labels(page)).toEqual(['Monthly payment', 'Payoff', 'You save']);
    });

    test('Loan officer, wide and narrow', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await setRole(page, 'Loan officer');
      await enter(page, E1);
      const all = ['Monthly payment', 'Final payment', 'Total interest', 'Total paid', 'Payoff'];
      expect(await labels(page)).toEqual(all);
      await expect(barFigure(page, 'Total interest')).toHaveText('$382,636.71');
      await enter(page, withPrepay);
      expect(await labels(page)).toEqual(all);
      const d = await details(page);
      await expect(barFigure(page, 'Final payment')).toHaveText(d['Final payment'][1]);
      await expect(barFigure(page, 'Total paid')).toHaveText(d['Total paid'][1]);
      await expect(barFigure(page, 'Total interest')).toContainText(d['Total interest'][1]);
      await expect(barFigure(page, 'Total interest')).toContainText('−$91,624.68 saved');
      await expect(barFigure(page, 'Payoff')).toHaveText('Feb 2052');
      await page.setViewportSize({ width: 375, height: 800 });
      expect(await labels(page)).toEqual(['Monthly payment', 'Total interest', 'Payoff']);
    });
  });

  test('AC-2.11 Details opens the table without moving the button or figures', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await enter(page, E1);
    const btn = detailsButton(page);
    const figure = barFigure(page, 'Monthly payment');
    const btnBefore = await btn.boundingBox();
    const figBefore = await figure.boundingBox();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await btn.click();
    await expect(detailsTable(page)).toBeVisible();
    await expect(btn).toHaveText('Hide details');
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    const btnAfter = await btn.boundingBox();
    expect(btnAfter).toEqual(btnBefore); // same width, height (one line) and position
    expect(await figure.boundingBox()).toEqual(figBefore);
    // The table opens above the figures.
    const table = await detailsTable(page).boundingBox();
    expect(table!.y + table!.height).toBeLessThanOrEqual(figBefore!.y);
    await btn.click();
    await expect(detailsTable(page)).toHaveCount(0);
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
  });

  test('AC-2.11 Hide details stays on one line on a phone', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 375, height: 800 });
    await enter(page, E1);
    const btn = detailsButton(page);
    const before = await btn.boundingBox();
    await btn.click();
    await expect(btn).toHaveText('Hide details');
    expect(await btn.boundingBox()).toEqual(before);
  });

  test('AC-2.12 empty or invalid input shows only M0', async ({ page }) => {
    await enter(page, E1);
    await expect(barFigure(page, 'Monthly payment')).toBeVisible();
    await field.apr(page).fill('abc');
    await expect(bar(page)).toHaveText('Your monthly payment and totals will appear here.');
    await field.apr(page).fill('');
    await expect(bar(page)).toHaveText('Your monthly payment and totals will appear here.');
  });

  test('AC-2.13 figures keep position and width when values change', async ({ page }) => {
    // Measure the settled layout, not the fade/slide-in animations.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const role of ['Borrower', 'Loan officer'] as const) {
      await setRole(page, role);
      // A prepayment that stays valid for both 30 years and 30 months.
      await enter(page, { ...E1, prepayAmount: '5000', prepayMonth: '12' });
      await details(page);
      const boxes = async () => {
        const figs = await bar(page).locator('dl > div:visible > dd').all();
        const cols = await detailsTable(page).locator('tbody tr:first-child td').all();
        return Promise.all([...figs, ...cols].map((l) => l.boundingBox()));
      };
      const years = await boxes();
      await setUnit(page, 'months');
      await expect(barFigure(page, 'Payoff')).not.toHaveText('Feb 2052');
      const months = await boxes();
      expect(months, role).toEqual(years);
      await setUnit(page, 'years');
      await detailsButton(page).click();
    }
  });
});
