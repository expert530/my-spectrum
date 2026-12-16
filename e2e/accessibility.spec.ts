/**
 * @file e2e/accessibility.spec.ts
 * @description Automated WCAG 2.2 AA checks (axe-core) across the main views and colour schemes.
 */

import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const SHARED = '/?f=3&si=2&ss=4&ms=1&rp=5&er=0&name=Sam';

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function openShareView(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: /everything on one page/i }).click();
  await page.getByRole('button', { name: /ready to share/i }).click();
  await expect(page.getByRole('heading', { name: /share your profile/i })).toBeVisible();
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`axe (${colorScheme})`, () => {
    test.use({ colorScheme });

    test('welcome, rating, review and about views have no violations', async ({ page }) => {
      await page.goto('/');
      await expectNoViolations(page);
      await page.getByRole('button', { name: /^Start/ }).click();
      await expectNoViolations(page);
      for (let i = 0; i < 6; i++) {
        await page.getByRole('button', { name: /^(Next|Review)/ }).click();
      }
      await expect(page.getByRole('heading', { name: /does this look right/i })).toBeVisible();
      await expectNoViolations(page);
      await page.getByRole('button', { name: /about & contact/i }).click();
      await expectNoViolations(page);
    });

    test('one-page editor has no violations', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: /everything on one page/i }).click();
      await expectNoViolations(page);
    });

    test('share view with every section expanded has no violations', async ({ page }) => {
      await openShareView(page);
      await page.getByText('More ways to share').click();
      await page.getByRole('button', { name: /view as plain text/i }).click();
      for (const id of ['strategies', 'resources']) {
        await page.locator(`#${id}-heading button`).click();
      }
      await expectNoViolations(page);
    });

    test('viewing mode has no violations', async ({ page }) => {
      await page.goto(SHARED);
      await expectNoViolations(page);
    });
  });
}

test.describe('keyboard and reflow', () => {
  test('skip link is the first tab stop and moves focus to main', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.locator('body').press('Tab');
    const skip = page.getByRole('link', { name: /skip to main content/i });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
  });

  test('collapsed sections are not reachable by keyboard', async ({ page }) => {
    await openShareView(page);
    await expect(page.locator('#strategies-content')).toHaveAttribute('inert', '');
  });

  test('view changes update the document title', async ({ page }) => {
    await openShareView(page);
    await expect(page).toHaveTitle(/Share your profile/);
  });

  test('content reflows at 320px without horizontal scrolling (WCAG 1.4.10)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
