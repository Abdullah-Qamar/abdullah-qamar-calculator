// US-7 (keyboard, screen reader, phone), US-14 (role) and US-15 (theme).
// Test names carry the AC IDs from docs/user-stories.md.
import AxeBuilder from '@axe-core/playwright';
import { type Locator, type Page } from '@playwright/test';
import {
  bar,
  barFigure,
  details,
  E1,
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
} from './support';

test.beforeEach(async ({ page }) => open(page));

async function tabTo(page: Page, target: Locator, max = 25) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Could not reach ${target} with Tab`);
}

async function contrastViolations(page: Page) {
  const r = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  return r.violations.flatMap((v) =>
    v.nodes.map(
      (n) => `${n.target.join(' ')}: ${n.failureSummary?.split('\n').slice(1).join(' ')}`,
    ),
  );
}

test.describe('US-7 Keyboard, screen reader and phone', () => {
  test('AC-7.1 E1 with a prepayment can be entered with the keyboard only', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-13T12:00:00'));
    await page.reload();
    await page.locator('body').focus();
    await tabTo(page, field.amount(page));
    await page.keyboard.type('300000');
    await page.keyboard.press('Tab');
    await expect(field.apr(page)).toBeFocused();
    await page.keyboard.type('6.5');
    await page.keyboard.press('Tab');
    await expect(field.term(page)).toBeFocused();
    await page.keyboard.type('30');
    await tabTo(page, field.startMonth(page));
    // Native select: type-ahead picks an option from the keyboard (arrow keys open the popup on
    // macOS, which the test can't see, so type-ahead is used to show it's keyboard-operable).
    await page.keyboard.type('F');
    await expect(field.startMonth(page).locator('option:checked')).toHaveText('Feb');
    await page.waitForTimeout(1100); // type-ahead joins keys typed within ~1 s
    await page.keyboard.type('Jan');
    await expect(field.startMonth(page).locator('option:checked')).toHaveText('Jan');
    await page.keyboard.press('Tab');
    await expect(field.startYear(page)).toBeFocused();
    await tabTo(page, field.prepayAmount(page));
    await page.keyboard.type('20000');
    await page.keyboard.press('Tab');
    await expect(field.prepayMonth(page)).toBeFocused();
    await page.keyboard.type('12');
    await page.keyboard.press('Tab');
    await expect(barFigure(page, 'Monthly payment')).toHaveText('$1,896.20');
    await expect(barFigure(page, 'You save')).toContainText('$91,624.68');
    // The schedule and details can be opened from the keyboard too.
    await tabTo(page, scheduleButton(page), 40);
    await page.keyboard.press('Enter');
    await expect(scheduleTable(page)).toBeVisible();
  });

  test('AC-7.2 every input has a visible, linked label', async ({ page }) => {
    for (const label of [
      'Loan amount',
      'Interest rate (APR)',
      'Loan term',
      'First payment month',
      'Prepayment amount',
      'Paid with payment number',
    ]) {
      await expect(page.locator('label', { hasText: label })).toBeVisible();
    }
    for (const f of Object.values(field)) await expect(f(page)).toHaveCount(1);
    // Every form control has an accessible name.
    const unnamed = await page
      .locator('input, select')
      .evaluateAll((els) =>
        els.filter(
          (el) => !(el as HTMLInputElement).labels?.length && !el.getAttribute('aria-label'),
        ),
      );
    expect(unnamed).toHaveLength(0);
  });

  test('AC-7.3 the summary is announced politely once per pause; the schedule is not', async ({
    page,
  }) => {
    const live = page.locator('[aria-live="polite"]').filter({ hasNotText: 'Out of date' });
    await enter(page, { apr: '6.5', term: '30' });
    await page.evaluate(() => {
      const el = Array.from(document.querySelectorAll('[aria-live="polite"]')).find(
        (n) => n.getAttribute('role') !== 'status',
      )!;
      (window as unknown as { changes: string[] }).changes = [];
      new MutationObserver(() =>
        (window as unknown as { changes: string[] }).changes.push(el.textContent ?? ''),
      ).observe(el, { childList: true, characterData: true, subtree: true });
    });
    // Each keystroke from 1000 on is a valid amount with a new result.
    await field.amount(page).pressSequentially('300000', { delay: 120 });
    await expect(live).toContainText('Monthly payment $1,896.20');
    await page.waitForTimeout(1000);
    const changes = await page.evaluate(() => (window as unknown as { changes: string[] }).changes);
    expect(changes).toHaveLength(1);
    // The schedule is not inside a live region.
    await scheduleButton(page).click();
    const inLive = await scheduleTable(page).evaluate((t) => !!t.closest('[aria-live]'));
    expect(inLive).toBe(false);
  });

  test('AC-7.4 the schedule is a table with a caption, scope=col headers, text-marked prepayment', async ({
    page,
  }) => {
    await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
    await scheduleButton(page).click();
    const table = scheduleTable(page);
    await expect(table.locator('caption')).toHaveText(
      'Schedule with a $20,000.00 prepayment in month 12',
    );
    await expect(table.locator('thead th[scope="col"]')).toHaveCount(7);
    await expandAll(page);
    const s = await readSchedule(page);
    expect(s.months.filter((r) => r[0].includes('(prepayment)'))).toHaveLength(1);
  });

  test('AC-7.5 at 375 px the page does not scroll sideways; the schedule scrolls in its box', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
    await scheduleButton(page).click();
    await expandAll(page);
    await details(page);
    const page_ = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      width: document.documentElement.clientWidth,
    }));
    expect(page_.scroll).toBeLessThanOrEqual(page_.width);
    const box = page.locator('div[role="region"][aria-label^="Schedule with"]');
    const s = await box.evaluate((el) => ({
      overflowX: getComputedStyle(el).overflowX,
      scroll: el.scrollWidth,
      width: el.clientWidth,
    }));
    expect(['auto', 'scroll']).toContain(s.overflowX);
    expect(s.scroll).toBeGreaterThan(s.width);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`AC-7.6 / AC-15.3 text contrast meets WCAG AA (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      // Empty state, then errors, then results with details, then the schedule.
      expect(await contrastViolations(page), 'empty').toEqual([]);
      await enter(page, { amount: 'abc', apr: '6.5', term: '30' });
      expect(await contrastViolations(page), 'errors').toEqual([]);
      await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
      await scheduleButton(page).click();
      await expandAll(page);
      expect(await contrastViolations(page), 'schedule').toEqual([]);
      await details(page);
      expect(await contrastViolations(page), 'details').toEqual([]);
      for (const role of ['Loan officer', 'Borrower'] as const) {
        await setRole(page, role);
        expect(await contrastViolations(page), role).toEqual([]);
      }
    });
  }

  for (const theme of ['light', 'dark'] as const) {
    test(`AC-7.6 known gap: field outlines are faint but present (${theme})`, async ({ page }) => {
      // AC-7.6 covers text contrast only. Its "known gap" note (accepted by the product owner)
      // says field and dropdown outlines are about 1.3:1, below WCAG SC 1.4.11's 3:1. This test
      // records the measured ratios and guards against the outlines getting fainter still.
      await page.emulateMedia({ colorScheme: theme });
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const ratios = await page.evaluate(() => {
        const rgb = (c: string) => {
          const cv = document.createElement('canvas');
          cv.width = cv.height = 1;
          const x = cv.getContext('2d')!;
          x.fillStyle = c;
          x.fillRect(0, 0, 1, 1);
          return Array.from(x.getImageData(0, 0, 1, 1).data).slice(0, 3);
        };
        const lum = (c: number[]) => {
          const [r, g, b] = c.map((v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const ratio = (a: number[], b: number[]) => {
          const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
          return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
        };
        const page = rgb(getComputedStyle(document.body).backgroundColor);
        const out: Record<string, number> = {};
        for (const [name, el] of [
          ['loan amount box', document.getElementById('amount')!.parentElement!],
          ['first payment month', document.getElementById('start-month')!],
        ] as const) {
          const cs = getComputedStyle(el);
          const border = rgb(cs.borderTopColor);
          out[`${name} vs page`] = ratio(border, page);
          out[`${name} vs field`] = ratio(border, rgb(cs.backgroundColor));
        }
        return out;
      });
      for (const [name, r] of Object.entries(ratios)) {
        test.info().annotations.push({ type: 'known gap', description: `${name}: ${r}:1` });
        expect.soft(r, `${name} contrast ${r}:1`).toBeGreaterThanOrEqual(1.2);
      }
    });
  }
});

test.describe('US-14 Choose my role', () => {
  const group = (p: Page) => p.getByRole('radiogroup', { name: 'I am a' });

  test('AC-14.1 two-option switch "I am a"; Borrower by default; "Officer" on a phone', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(group(page).getByRole('radio')).toHaveCount(2);
    await expect(group(page).getByRole('radio', { name: 'Borrower' })).toBeChecked();
    await expect(group(page).getByRole('radio', { name: 'Loan officer' })).not.toBeChecked();
    await expect(group(page).getByRole('radio', { name: 'Loan officer' })).toHaveText(
      'Loan officer',
      { useInnerText: true },
    );
    await page.setViewportSize({ width: 375, height: 800 });
    await expect(group(page).getByRole('radio', { name: 'Loan officer' })).toHaveText('Officer', {
      useInnerText: true,
    });
  });

  test('AC-14.2 the role is remembered after a reload', async ({ page }) => {
    await setRole(page, 'Loan officer');
    await page.reload();
    await expect(group(page).getByRole('radio', { name: 'Loan officer' })).toBeChecked();
    await setRole(page, 'Borrower');
    await page.reload();
    await expect(group(page).getByRole('radio', { name: 'Borrower' })).toBeChecked();
  });

  test('AC-14.3 intro, info tips, footnote, bar and open years follow the role', async ({
    page,
  }) => {
    const intro = page.locator('h1 + p');
    const footnote = page.locator('main > div:last-child > p');
    const tip = async (name: string) => {
      await page.getByRole('button', { name }).click();
      const text = await page.getByRole('tooltip').innerText();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('tooltip')).toHaveCount(0);
      return text;
    };
    await enter(page, { ...E1, prepayAmount: '5000', prepayMonth: '30' });
    await scheduleButton(page).click();
    const read = async () => ({
      intro: await intro.innerText(),
      footnote: await footnote.innerText(),
      loanTip: await tip('About Your loan'),
      prepayTip: await tip('About One-time prepayment'),
      bar: await bar(page).locator('dl > div:visible > dt').allInnerTexts(),
      openMonths: (await readSchedule(page)).months.length,
    });
    const borrower = await read();
    await setRole(page, 'Loan officer');
    const officer = await read();
    expect(officer.intro).not.toBe(borrower.intro);
    expect(officer.footnote).not.toBe(borrower.footnote);
    expect(officer.loanTip).not.toBe(borrower.loanTip);
    expect(officer.prepayTip).not.toBe(borrower.prepayTip);
    expect(borrower.bar).toContain('You save');
    expect(officer.bar).toContain('Total paid');
    expect(borrower.openMonths).toBe(12);
    expect(officer.openMonths).toBe(345);
  });

  test('AC-14.4 changing the role changes no calculated figure', async ({ page }) => {
    await enter(page, { ...E1, prepayAmount: '20000', prepayMonth: '12' });
    await scheduleButton(page).click();
    await expandAll(page);
    const borrower = { d: await details(page), s: await readSchedule(page) };
    await setRole(page, 'Loan officer');
    await expandAll(page);
    const officer = { d: await details(page), s: await readSchedule(page) };
    expect(officer).toEqual(borrower);
  });
});

test.describe('US-15 Use a light or dark theme', () => {
  const themeButton = (p: Page) => p.getByRole('button', { name: /^Theme: / });

  test('AC-15.1 theme menu with Light, Dark and System; System follows the OS live', async ({
    page,
  }) => {
    await expect(themeButton(page)).toHaveAccessibleName('Theme: System');
    await themeButton(page).click();
    await expect(page.getByRole('menuitemradio')).toHaveText(['Light', 'Dark', 'System']);
    await expect(page.getByRole('menuitemradio', { name: 'System' })).toBeChecked();
    await page.keyboard.press('Escape');
    const html = page.locator('html');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveAttribute('data-theme', 'light');

    await themeButton(page).click();
    await page.getByRole('menuitemradio', { name: 'Dark' }).click();
    await expect(themeButton(page)).toHaveAccessibleName('Theme: Dark');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveAttribute('data-theme', 'dark'); // an explicit choice wins
  });

  for (const [choice, os] of [
    ['Dark', 'light'],
    ['Light', 'dark'],
  ] as const) {
    test(`AC-15.2 "${choice}" is used from the first paint after a reload (OS ${os})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: os });
      await themeButton(page).click();
      await page.getByRole('menuitemradio', { name: choice }).click();
      // Record the theme attribute the moment it is first set, and whether <body> existed yet.
      await page.addInitScript(() => {
        const w = window as unknown as { firstTheme?: { theme?: string; bodyExists: boolean } };
        new MutationObserver((_, obs) => {
          if (document.documentElement?.dataset.theme) {
            w.firstTheme = {
              theme: document.documentElement.dataset.theme,
              bodyExists: !!document.body,
            };
            obs.disconnect();
          }
        }).observe(document, { attributes: true, childList: true, subtree: true });
      });
      await page.reload();
      const first = await page.evaluate(
        () => (window as unknown as { firstTheme?: unknown }).firstTheme,
      );
      expect(first).toEqual({ theme: choice.toLowerCase(), bodyExists: false });
      await expect(themeButton(page)).toHaveAccessibleName(`Theme: ${choice}`);
    });
  }
});
