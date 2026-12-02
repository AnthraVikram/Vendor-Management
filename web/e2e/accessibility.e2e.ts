import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { SIGNED_IN_PAGES, SIGNED_OUT_PAGES, expectNoSidewaysScroll, openPage, stubApi } from './fixtures';

// VM-005 T019 (FR-024, FR-027, SC-002): automated WCAG 2.2 A and AA rules, keyboard-only navigation, visible focus on
// near-black surfaces, 44-pixel touch targets on phones, 200% zoom and reduced motion. These supplement the manual
// accessibility review (T020); they certify nothing (constitution II, DEC-19).

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const width of [1280, 390]) {
  test.describe(`automated WCAG 2.2 A and AA checks at ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });
    const all = [...SIGNED_IN_PAGES.map((target) => ({ ...target, signedIn: true })), ...SIGNED_OUT_PAGES.map((target) => ({ ...target, signedIn: false }))];
    for (const target of all) {
      test(`${target.name} reports no violation`, async ({ page }) => {
        await stubApi(page, { signedIn: target.signedIn });
        await openPage(page, target.hash, target.ready);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`)).toEqual([]);
      });
    }
  });
}

test('keyboard only: the top bar is reached in order, with a visible yellow ring on near-black', async ({ page }) => {
  await stubApi(page);
  await openPage(page, '/projects', 'Projects');
  const reached: string[] = [];
  for (let step = 0; step < 6; step += 1) {
    await page.keyboard.press('Tab');
    reached.push(await page.evaluate(() => document.activeElement?.textContent?.trim() || document.activeElement?.getAttribute('aria-label') || ''));
  }
  expect(reached.slice(0, 5)).toEqual(['IICON', 'Dashboard', 'Projects', 'Vendors', 'Staff']);
  // The search field shows focus with a ring shadow instead of an outline; either counts as visible.
  const visible = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement as Element);
    return style.outlineStyle !== 'none' || style.boxShadow !== 'none';
  });
  expect(visible).toBe(true);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Projects' }).focus();
  expect(await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineColor)).toBe('rgb(245, 196, 0)');
});

test('keyboard only: open a project and move between its tabs', async ({ page }) => {
  await stubApi(page);
  await openPage(page, '/projects', 'Projects');
  await page.getByRole('button', { name: 'Lake House' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Lake House' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Project areas' }).getByRole('link', { name: 'Vendors' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Past vendors' })).toBeVisible();
});

test.describe('phones (FR-027)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const target of SIGNED_IN_PAGES.filter((candidate) => ['dashboard', 'vendors', 'projects', 'project vendors', 'project board', 'project list and timeline', 'staff', 'profile'].includes(candidate.name))) {
    test(`${target.name}: every button, field and menu item is at least 44 px tall`, async ({ page }) => {
      await stubApi(page);
      await openPage(page, target.hash, target.ready);
      await page.getByRole('button', { name: 'Menu' }).click();
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('button:not(.link-button), a.button, input:not([type="checkbox"]):not([type="radio"]):not([type="file"]), select, .main-nav a, .project-tabs a')]
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return box.width > 0 && box.height > 0 && box.height < 44;
          })
          .map((element) => `${element.tagName} ${element.textContent?.trim() || element.getAttribute('aria-label')} ${element.getBoundingClientRect().height}`),
      );
      expect(small).toEqual([]);
    });
  }
});

test('200% zoom keeps every page usable without sideways scrolling', async ({ page }) => {
  // A 1280 px window at 200% zoom lays out like a 640 px one.
  await page.setViewportSize({ width: 640, height: 450 });
  await stubApi(page);
  for (const target of SIGNED_IN_PAGES) {
    await openPage(page, target.hash, target.ready);
    await expectNoSidewaysScroll(page);
  }
});

test('reduced motion turns off transitions and animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await stubApi(page);
  await openPage(page, '/vendors', 'Vendors');
  const motion = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector('button') as Element);
    return { transition: style.transitionDuration, animation: style.animationName };
  });
  expect(motion.transition).toBe('0s');
  expect(motion.animation).toBe('none');
});
