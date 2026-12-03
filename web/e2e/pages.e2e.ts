import { expect, test } from '@playwright/test';
import { GREETING, SIGNED_IN_PAGES, SIGNED_OUT_PAGES, WIDTHS, expectNoSidewaysScroll, openPage, stubApi } from './fixtures';

// VM-005 T018 (FR-026, SC-004): every existing page at 375, 390, 768 and 1280 pixels, with no sideways scrolling.

for (const width of WIDTHS) {
  test.describe(`${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const target of SIGNED_IN_PAGES) {
      test(`${target.name} fits without sideways scrolling`, async ({ page }) => {
        await stubApi(page);
        await openPage(page, target.hash, target.ready);
        await expectNoSidewaysScroll(page);
      });
    }

    for (const target of SIGNED_OUT_PAGES) {
      test(`${target.name} fits without sideways scrolling`, async ({ page }) => {
        await stubApi(page, { signedIn: false });
        await openPage(page, target.hash, target.ready);
        await expectNoSidewaysScroll(page);
      });
    }
  });
}

test.describe('navigation journeys (FR-006, FR-009, FR-032)', () => {
  test('an Office Team member sees no Staff item', async ({ page }) => {
    await stubApi(page, { role: 'OFFICE_TEAM' });
    await openPage(page, '/dashboard', GREETING);
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(['Dashboard', 'Projects', 'Vendors']);
  });

  test('at phone width the menu opens the same destinations and closes on Escape', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await stubApi(page);
    await openPage(page, '/dashboard', GREETING);
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav).toBeHidden();
    const menu = page.getByRole('button', { name: 'Menu' });
    await menu.click();
    await expect(nav.getByRole('link')).toHaveText(['Dashboard', 'Projects', 'Vendors', 'Staff']);
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await expect(menu).toBeFocused();
    await menu.click();
    await nav.getByRole('link', { name: 'Projects' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
    await expect(nav).toBeHidden();
  });

  test('a project tab survives a reload (FR-013)', async ({ page }) => {
    await stubApi(page);
    await openPage(page, '/projects/p1', 'Lake House');
    await page.getByRole('navigation', { name: 'Project areas' }).getByRole('link', { name: 'Documents' }).click();
    await expect(page).toHaveURL(/tab=documents/);
    await page.reload();
    await expect(page.getByRole('navigation', { name: 'Project areas' }).getByRole('link', { name: 'Documents' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { name: 'Documents', level: 2 })).toBeVisible();
  });
});
