// US-5 (messages for invalid input) and US-6 (edit and see everything update).
// Test names carry the AC IDs from docs/user-stories.md.
import { type Locator, type Page } from '@playwright/test';
import {
  bar,
  barFigure,
  details,
  E1,
  E2,
  enter,
  errorFor,
  expandAll,
  expect,
  field,
  open,
  readSchedule,
  scheduleButton,
  scheduleTable,
  setUnit,
  test,
} from './support';

test.beforeEach(async ({ page }) => open(page));

const M0 = 'Your monthly payment and totals will appear here.';
const STALE = 'Out of date: your inputs changed. Update the schedule to see the new figures.';
const STALE_INVALID = 'Out of date: fix the inputs above, then update the schedule.';

async function leaveWith(loc: Locator, value: string) {
  await loc.fill(value);
  await loc.blur();
}

async function expectError(loc: Locator, message: string | undefined, why: string) {
  if (message === undefined) {
    await expect(loc, why).not.toHaveAttribute('aria-invalid', 'true');
    expect(await errorFor(loc), why).toBe('');
  } else {
    await expect(loc, why).toHaveAttribute('aria-invalid', 'true');
    await expect.poll(() => errorFor(loc), { message: why }).toBe(message);
  }
}

const staleStatus = (p: Page) => p.getByRole('status').filter({ hasText: 'Out of date' });

test.describe('US-5 Get clear messages for invalid input', () => {
  test('AC-5.1 loan amount messages', async ({ page }) => {
    const cases: [string, string][] = [
      ['', 'Enter a loan amount.'],
      ['abc', 'Enter the loan amount as a number, like 250000.'],
      ['12a00', 'Enter the loan amount as a number, like 250000.'],
      ['1e5', 'Enter the loan amount as a number, like 250000.'],
      ['1000.555', "Loan amount can't have more than 2 decimal places."],
      ['999.99', 'Loan amount must be between $1,000 and $100,000,000.'],
      ['-5000', 'Loan amount must be between $1,000 and $100,000,000.'],
      ['100000001', 'Loan amount must be between $1,000 and $100,000,000.'],
    ];
    for (const [value, message] of cases) {
      await leaveWith(field.amount(page), value);
      await expectError(field.amount(page), message, `amount "${value}"`);
    }
  });

  test('AC-5.2 interest rate messages; 0 and 36 accepted', async ({ page }) => {
    const cases: [string, string | undefined][] = [
      ['', 'Enter an interest rate.'],
      ['six', 'Enter the interest rate as a number, like 6.5.'],
      ['6.1255', "Interest rate can't have more than 3 decimal places."],
      ['36.001', 'Interest rate must be between 0% and 36%.'],
      ['-1', 'Interest rate must be between 0% and 36%.'],
      ['0', undefined],
      ['36', undefined],
    ];
    for (const [value, message] of cases) {
      await leaveWith(field.apr(page), value);
      await expectError(field.apr(page), message, `apr "${value}"`);
    }
  });

  test('AC-5.3 loan term messages', async ({ page }) => {
    const cases: [string, 'years' | 'months', string][] = [
      ['', 'years', 'Enter a loan term.'],
      ['2.5', 'years', 'Loan term must be a whole number.'],
      ['0', 'years', 'Loan term must be between 1 and 30 years.'],
      ['31', 'years', 'Loan term must be between 1 and 30 years.'],
      ['0', 'months', 'Loan term must be between 1 and 360 months.'],
      ['361', 'months', 'Loan term must be between 1 and 360 months.'],
    ];
    for (const [value, unit, message] of cases) {
      await setUnit(page, unit);
      await leaveWith(field.term(page), value);
      await expectError(field.term(page), message, `term "${value}" ${unit}`);
    }
  });

  test('AC-5.4 prepayment messages (with E1)', async ({ page }) => {
    await enter(page, E1);
    const m18 = 'Prepayment month must be a whole number from 1 to 359.';
    const cases: [string, string, string | undefined, string | undefined][] = [
      ['5000', '', undefined, 'Enter the month for this prepayment.'],
      ['', '12', 'Enter the prepayment amount.', undefined],
      ['abc', '12', 'Enter the prepayment amount as a number, like 5000.', undefined],
      ['100.555', '12', "Prepayment can't have more than 2 decimal places.", undefined],
      ['0', '12', 'Prepayment must be more than $0.00.', undefined],
      ['5000', '0', undefined, m18],
      ['5000', '360', undefined, m18],
      ['300000', '12', 'The most you can prepay in month 12 is $296,646.88.', undefined],
    ];
    for (const [amount, month, onAmount, onMonth] of cases) {
      await leaveWith(field.prepayAmount(page), amount);
      await leaveWith(field.prepayMonth(page), month);
      const why = `prepay "${amount}" / "${month}"`;
      await expectError(field.prepayAmount(page), onAmount, `${why} (amount)`);
      await expectError(field.prepayMonth(page), onMonth, `${why} (month)`);
    }
  });

  test('AC-5.5 invalid input: M0, Show schedule disabled, an existing schedule goes stale', async ({
    page,
  }) => {
    await leaveWith(field.amount(page), 'abc');
    await expect(bar(page)).toHaveText(M0);
    await expect(scheduleButton(page)).toBeDisabled();

    await enter(page, E1);
    await scheduleButton(page).click();
    await expect(scheduleTable(page)).toBeVisible();
    await leaveWith(field.amount(page), 'abc');
    await expect(bar(page)).toHaveText(M0);
    await expect(scheduleTable(page)).toBeVisible();
    await expect(staleStatus(page)).toHaveText(STALE_INVALID);
    await expect(page.getByRole('button', { name: 'Update schedule' })).toBeDisabled();
  });

  test('AC-5.6 invalid or half-entered prepayment: one column, schedule without it', async ({
    page,
  }) => {
    for (const [prepayAmount, prepayMonth] of [
      ['5000', ''],
      ['', '12'],
      ['300000', '12'],
    ]) {
      await enter(page, { ...E1, prepayAmount, prepayMonth });
      // The schedule without a prepayment is the same for every case, so it is built once.
      if (await scheduleButton(page).isVisible()) await scheduleButton(page).click();
      await expect(page.getByRole('status').filter({ hasText: 'Out of date' })).toHaveCount(0);
      await expect(page.getByRole('table', { name: 'Payment schedule' })).toBeVisible();
      await expect(page.getByText('360 payments · 30 years')).toBeVisible();
      const d = await details(page);
      expect(d['Monthly payment']).toHaveLength(1);
      await page.getByRole('button', { name: 'Hide details' }).click();
    }
  });

  test('AC-5.7 odd inputs never show NaN, Infinity or undefined, and log no errors', async ({
    page,
  }) => {
    // The auto "guard" fixture checks the page text and the console after the test too.
    const odd = [
      'NaN',
      'Infinity',
      '-Infinity',
      '1e400',
      '9'.repeat(40),
      '-0',
      '.5',
      '5.',
      '0x10',
      '$',
      '%',
      ',',
      '1,,000',
      '١٢٣',
      '<b>1</b>',
      ' ',
    ];
    const check = async (why: string) => {
      const text = await page.locator('body').innerText();
      expect(text, why).not.toMatch(/NaN|Infinity|undefined/);
    };
    for (const v of odd) {
      for (const f of [
        field.amount,
        field.apr,
        field.term,
        field.prepayAmount,
        field.prepayMonth,
      ]) {
        await leaveWith(f(page), v);
      }
      await check(`all fields "${v}"`);
    }
    // Valid loan with odd prepayment values, including a huge payment number.
    await enter(page, E1);
    for (const v of odd) {
      await leaveWith(field.prepayAmount(page), '5000');
      await leaveWith(field.prepayMonth(page), v);
      await check(`prepay month "${v}"`);
      await leaveWith(field.prepayAmount(page), v);
      await leaveWith(field.prepayMonth(page), '12');
      await check(`prepay amount "${v}"`);
    }
    // The prepayment-month hint only names a due date for payments that can exist (1 to n − 1),
    // even before the field is left.
    const hint = page.locator('#prepay-month-hint');
    await leaveWith(field.prepayAmount(page), '');
    await page.reload();
    await enter(page, E1);
    for (const [typed, shown] of [
      ['12', 'Payment 12 is due Dec 2027.'],
      ['359', 'Payment 359 is due Nov 2056.'],
      ['360', 'Payment 1 is your first payment month.'],
      ['99999999999999999999999', 'Payment 1 is your first payment month.'],
      ['1e400', 'Payment 1 is your first payment month.'],
    ]) {
      await field.prepayMonth(page).fill(typed);
      await expect(hint, typed).toHaveText(shown);
    }
    // Extremes of the valid ranges.
    for (const input of [
      { amount: '100000000', apr: '36', term: '360', unit: 'months' as const },
      { amount: '1000', apr: '0', term: '360', unit: 'months' as const },
      { amount: '1000', apr: '0.001', term: '1', unit: 'months' as const },
    ]) {
      await enter(page, input);
      await scheduleButton(page).click();
      await details(page);
      await check(JSON.stringify(input));
      await page.getByRole('button', { name: 'Hide details' }).click();
    }
  });

  test('AC-5.8 errors set aria-invalid and are linked by aria-describedby with text', async ({
    page,
  }) => {
    await leaveWith(field.amount(page), 'abc');
    const amount = field.amount(page);
    await expect(amount).toHaveAttribute('aria-invalid', 'true');
    const ids = (await amount.getAttribute('aria-describedby'))!.split(' ');
    const texts = await Promise.all(ids.map((id) => page.locator(`#${id}`).innerText()));
    expect(texts.join(' ')).toContain('Enter the loan amount as a number, like 250000.');
    await expect(amount).toHaveAccessibleDescription(/Enter the loan amount as a number/);
  });
});

test.describe('US-6 Edit any input and see everything update', () => {
  test('AC-6.1 changing the term updates the summary and marks the schedule stale', async ({
    page,
  }) => {
    await enter(page, E1);
    await scheduleButton(page).click();
    await field.term(page).fill('15');
    await expect(barFigure(page, 'Monthly payment')).not.toHaveText('$1,896.20');
    await expect(staleStatus(page)).toHaveText(STALE);
    await page.getByRole('button', { name: 'Update schedule' }).click();
    await expect(page.getByText('180 payments · 15 years')).toBeVisible();
    await expandAll(page);
    expect((await readSchedule(page)).months).toHaveLength(180);
  });

  test('AC-6.2 changing the APR updates the payment; no Calculate button', async ({ page }) => {
    await enter(page, E1);
    await field.apr(page).fill('7');
    await expect(barFigure(page, 'Monthly payment')).toHaveText('$1,995.91');
    await expect(page.getByRole('button', { name: /calculate/i })).toHaveCount(0);
    await expect(page.locator('[type="submit"]')).toHaveCount(0);
  });

  test('AC-6.3 clearing the amount shows M0; retyping restores E1', async ({ page }) => {
    await enter(page, E1);
    await field.amount(page).fill('');
    await expect(bar(page)).toHaveText(M0);
    await field.amount(page).fill('300000');
    await expect(barFigure(page, 'Monthly payment')).toHaveText('$1,896.20');
  });

  test('AC-6.4 shortening the term invalidates the prepayment month', async ({ page }) => {
    await enter(page, { ...E1, prepayAmount: '5000', prepayMonth: '200' });
    expect((await details(page))['Monthly payment']).toHaveLength(2);
    await page.getByRole('button', { name: 'Hide details' }).click();
    await leaveWith(field.term(page), '10');
    await expectError(
      field.prepayMonth(page),
      'Prepayment month must be a whole number from 1 to 119.',
      'M18',
    );
    await scheduleButton(page).click();
    await expect(page.getByRole('table', { name: 'Payment schedule' })).toBeVisible();
    await expect(page.getByText('120 payments · 10 years')).toBeVisible();
    const d = await details(page);
    expect(d['Monthly payment']).toHaveLength(1);
    expect(d['Number of payments']).toEqual(['120']);
  });

  test('AC-6.5 shrinking the loan below the prepayment shows M19', async ({ page }) => {
    await enter(page, { ...E2, prepayAmount: '5000', prepayMonth: '12' });
    await leaveWith(field.amount(page), '5000');
    await expectError(
      field.prepayAmount(page),
      'The most you can prepay in month 12 is $4,134.46.',
      'M19',
    );
    expect((await details(page))['Monthly payment']).toHaveLength(1);
  });

  test('AC-6.6 the unit toggle switches Years/Months, keeps the value and its width', async ({
    page,
  }) => {
    await enter(page, E1);
    const toggle = field.unit(page);
    await expect(toggle).toHaveAccessibleName('Years, switch to months');
    const w = (await toggle.boundingBox())!.width;
    await toggle.click();
    await expect(toggle).toHaveAccessibleName('Months, switch to years');
    await expect(toggle).toHaveText('Months', { useInnerText: true });
    await expect(field.term(page)).toHaveValue('30');
    expect((await details(page))['Number of payments']).toEqual(['30']);
    expect((await toggle.boundingBox())!.width).toBe(w);
    await toggle.click();
    await expect(toggle).toHaveText('Years', { useInnerText: true });
    expect((await details(page))['Number of payments']).toEqual(['360']);
  });

  test('AC-6.7 correcting an invalid field clears the error without leaving it', async ({
    page,
  }) => {
    await enter(page, { ...E1, amount: 'abc' });
    await expectError(field.amount(page), 'Enter the loan amount as a number, like 250000.', 'M2');
    await field.amount(page).focus();
    await field.amount(page).fill('300000');
    await expect(field.amount(page)).toBeFocused();
    await expectError(field.amount(page), undefined, 'cleared');
    await expect(barFigure(page, 'Monthly payment')).toHaveText('$1,896.20');
  });

  test('AC-6.8 a changed input marks the schedule out of date', async ({ page }) => {
    await enter(page, E1);
    await scheduleButton(page).click();
    await expandAll(page);
    const before = await readSchedule(page);
    await field.apr(page).fill('6.55');
    await expect(staleStatus(page)).toHaveText(STALE);
    await expect(page.getByRole('button', { name: 'Update schedule' })).toBeEnabled();
    await expect(page.getByText('— payments · — years')).toBeVisible();
    const s = await readSchedule(page);
    expect(s.months).toHaveLength(before.months.length);
    for (const r of [...s.months, ...s.years]) {
      expect(r.slice(2)).toEqual(['—', '—', '—', '—', '—']);
    }
    expect(s.total.slice(1, 5)).toEqual(['—', '—', '—', '—']);
    // Dates do not change while typing.
    expect(s.months.map((r) => r[1])).toEqual(before.months.map((r) => r[1]));
    const opacity = await scheduleTable(page).evaluate((el) =>
      Number(getComputedStyle(el).opacity),
    );
    expect(opacity).toBeLessThan(1);
  });

  test('AC-6.9 changing the inputs back clears the out-of-date state', async ({ page }) => {
    await enter(page, E1);
    await scheduleButton(page).click();
    await field.apr(page).fill('7');
    await expect(staleStatus(page)).toBeVisible();
    await field.apr(page).fill('6.5');
    await expect(staleStatus(page)).toHaveCount(0);
    await expect(page.getByText('360 payments · 30 years')).toBeVisible();
    await expect(page.getByRole('button', { name: /^(Show|Update) schedule$/ })).toHaveCount(0);
  });
});
