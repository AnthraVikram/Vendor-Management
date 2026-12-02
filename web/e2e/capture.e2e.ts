import { expect, test } from '@playwright/test';
import { POC_PAGES, stubPocApi } from './poc-data';

// VM-005 T035 (FR-043): captures each screenshot page at the screenshot's width (1150 px), at 1280 px and at 390 px,
// with stand-in data copying the screenshot's content. Runs only when CAPTURE_DIR is set (`npm run e2e` skips it), so
// ordinary test runs write no files. The images are placed beside the POC screenshots for the Product Owner (T036).
const dir = process.env.CAPTURE_DIR;
// CAPTURE_ONLY limits a run to the shots whose name starts with one of its comma-separated prefixes (VM-002 T037).
const only = process.env.CAPTURE_ONLY?.split(',').filter(Boolean);

test.describe('side-by-side capture for the visual sign-off (T035)', () => {
  test.skip(!dir, 'set CAPTURE_DIR to capture');
  for (const [width, height, label] of [[1150, 700, '1150'], [1280, 800, '1280'], [390, 844, '390']] as const) {
    for (const { shot, name, hash, ready, signedIn, focus, click } of POC_PAGES.filter((target) => !only || only.some((prefix) => target.shot.startsWith(prefix)))) {
      test(`${shot} ${name} at ${label} px`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await stubPocApi(page, signedIn !== false);
        await page.goto(`/#${hash}`);
        await expect(page.getByRole('heading', { level: 1, name: ready })).toBeVisible();
        if (click) await page.getByRole('button', { name: click, exact: true }).first().click();
        if (focus) await page.locator(focus).evaluate((element) => element.scrollIntoView());
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${dir}/${shot}-${name}-${label}.png` });
      });
    }
  }
});
