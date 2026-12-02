import { expect, test } from '@playwright/test';
import { openPage, SIGNED_IN_PAGES, stubApi } from './fixtures';

// VM-005 T035 (FR-041, SC-006): at 1280 by 800 no page shows an empty side band, a card stretched beyond its content,
// or an empty card left where an omitted feature would be. The side-by-side images themselves are in capture.e2e.ts.
test.describe('no dead space at 1280 by 800 (FR-041, SC-006)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const { name, hash, ready } of SIGNED_IN_PAGES) {
    test(`${name}: content fills the width and every card is as tall as its content`, async ({ page }) => {
      await stubApi(page);
      await openPage(page, hash, ready);
      const report = await page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        const first = document.querySelector('main.content > *')!.getBoundingClientRect();
        const stretched: string[] = [];
        const empty: string[] = [];
        for (const card of document.querySelectorAll<HTMLElement>('main .card')) {
          const box = card.getBoundingClientRect();
          if (box.height === 0) continue;
          if (!card.textContent?.trim()) {
            empty.push(card.className);
            continue;
          }
          const style = getComputedStyle(card);
          const contentBottom = Math.max(...[...card.children].map((child) => {
            const rect = child.getBoundingClientRect();
            return rect.height > 0 ? rect.bottom + parseFloat(getComputedStyle(child).marginBottom || '0') : -Infinity;
          }));
          const gap = box.bottom - parseFloat(style.paddingBottom) - parseFloat(style.borderBottomWidth) - contentBottom;
          if (gap > 4) stretched.push(`${card.className} (${Math.round(gap)} px below its content)`);
        }
        return { leftBand: first.left, rightBand: width - first.right, stretched, empty };
      });
      // 18 px margins (research R-08), so nothing wider than 20 px may be left at either side.
      expect(report.leftBand).toBeLessThanOrEqual(20);
      expect(report.rightBand).toBeLessThanOrEqual(20);
      expect(report.stretched).toEqual([]);
      expect(report.empty).toEqual([]);
    });
  }
});
