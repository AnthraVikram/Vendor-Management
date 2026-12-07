import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, GREETING, openPage, stubApi, vendorDetail } from './fixtures';

// VM-004 T034 (FR-034, FR-036, SC-006): the three bottom panels in a real browser, and the vendor workspace. Every /api
// call is answered in the browser; the feeds page by cursor exactly as the API does. All data is illustrative.

const created = (minutesAgo: number) => new Date(Date.UTC(2026, 11, 3, 6, 0) - minutesAgo * 60_000).toISOString();
const lake = { id: 'p1', name: 'Lake House' };

function feedRows(feed: string, index: number) {
  if (feed === 'delays-issues') {
    return { kind: index % 2 ? 'COORDINATION_ISSUE' : 'DELAY', id: `r${index}`, text: `Record ${index}: fittings delivery slipped`, project: lake, level: 'PROJECT', milestone: null, task: null, vendors: [], earlier_record: null, created_at: created(index * 7), created_by: { id: 'u1', name: 'Anita Rao' } };
  }
  if (feed === 'activity') {
    return { id: `h${index}`, action: 'EDITED', target: { kind: 'project', id: 'p1', name: `Lake House ${index}` }, changes: {}, details: {}, created_at: created(index * 11), created_by: { id: 'u1', name: 'Ravi Kumar' } };
  }
  return { id: `p${index}`, name: `Project ${index}`, status: 'ACTIVE', updated_at: created(index * 13), progress: { done: index, total: 30, percent: Math.round((index / 30) * 100) }, health: 'ONGOING' };
}

const TOTALS: Record<string, number> = { 'delays-issues': 26, activity: 27, 'recently-updated': 17 };

// Answers each feed 10 rows at a time; the cursor is the next row's index. Requests are counted per feed.
async function stubFeeds(page: Page, failOnce?: string) {
  const requests: Record<string, string[]> = { 'delays-issues': [], activity: [], 'recently-updated': [] };
  let failed = false;
  await page.route('**/api/dashboard/feeds/**', async (route) => {
    const url = new URL(route.request().url());
    const feed = url.pathname.split('/').pop()!;
    const start = Number(url.searchParams.get('cursor') ?? '0');
    requests[feed].push(url.searchParams.get('cursor') ?? 'first');
    if (failOnce === feed && start > 0 && !failed) {
      failed = true;
      return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Server error' }) });
    }
    const end = Math.min(start + 10, TOTALS[feed]);
    const items = Array.from({ length: end - start }, (_, offset) => feedRows(feed, start + offset));
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items, next_cursor: end < TOTALS[feed] ? String(end) : null }) });
  });
  return requests;
}

async function openDashboard(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  await stubApi(page);
  const requests = await stubFeeds(page);
  await openPage(page, '/dashboard', GREETING);
  await expect(page.locator('.feed-panel')).toHaveCount(3);
  await expect(page.locator('.feed-panel .feed-list, .feed-panel .timeline')).toHaveCount(3);
  return requests;
}

async function boxes(page: Page) {
  return page.locator('.feed-panel').evaluateAll((panels) => panels.map((panel) => {
    const box = panel.getBoundingClientRect();
    return { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) };
  }));
}

for (const width of [1150, 1280, 1440]) {
  test(`three equal, aligned panels in one row at ${width} px (SC-006)`, async ({ page }) => {
    await openDashboard(page, width);
    const [a, b, c] = await boxes(page);
    expect(new Set([a.height, b.height, c.height])).toEqual(new Set([420]));
    expect(new Set([a.width, b.width, c.width]).size).toBe(1);
    expect(new Set([a.y, b.y, c.y]).size).toBe(1);
    expect(a.x < b.x && b.x < c.x).toBe(true);
    await expectNoSidewaysScroll(page);
  });
}

for (const [width, height] of [[768, 380], [390, 360]] as const) {
  test(`stacked panels keep their fixed ${height} px height at ${width} px`, async ({ page }) => {
    await openDashboard(page, width);
    const panels = await boxes(page);
    expect(panels.map((panel) => panel.height)).toEqual([height, height, height]);
    expect(new Set(panels.map((panel) => panel.x)).size).toBe(1);
    expect(panels[0].y < panels[1].y && panels[1].y < panels[2].y).toBe(true);
    await expectNoSidewaysScroll(page);
  });
}

test('the panel lists scroll with no visible scrollbar or track', async ({ page }) => {
  await openDashboard(page, 1280);
  const viewports = await page.locator('.feed-viewport').evaluateAll((list) => list.map((element) => ({
    scrollbarWidth: getComputedStyle(element).scrollbarWidth,
    gutter: (element as HTMLElement).offsetWidth - element.clientWidth,
    overflowY: getComputedStyle(element).overflowY,
    scrollable: element.scrollHeight > element.clientHeight,
  })));
  for (const viewport of viewports) expect(viewport).toEqual({ scrollbarWidth: 'none', gutter: 0, overflowY: 'auto', scrollable: true });
});

test('wheel scrolling loads each panel page by page to the end, on its own, without moving the rows above', async ({ page }) => {
  const requests = await openDashboard(page, 1280);
  const delays = page.locator('.feed-panel').nth(0);
  const viewport = delays.locator('.feed-viewport');
  await expect(delays.getByText('Scroll for more')).toBeAttached();
  // Position inside the panel: at the panel's end the wheel carries on to the page, by design (overscroll chaining).
  const firstTop = await delays.locator('.feed-row').first().evaluate((row) => (row as HTMLElement).offsetTop);
  for (let turn = 0; turn < 12 && !(await delays.locator('.feed-state', { hasText: "That's everything" }).isVisible()); turn += 1) {
    await viewport.hover();
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(150);
  }
  await expect(delays.locator('.feed-state', { hasText: "That's everything" })).toBeVisible();
  await expect(delays.locator('.feed-row')).toHaveCount(26);
  expect(requests['delays-issues']).toEqual(['first', '10', '20']);
  // The other panels were not paged by this scrolling.
  expect(requests.activity).toEqual(['first']);
  expect(requests['recently-updated']).toEqual(['first']);
  await viewport.evaluate((element) => element.scrollTo(0, 0));
  expect(await delays.locator('.feed-row').first().evaluate((row) => (row as HTMLElement).offsetTop)).toBe(firstTop);
});

test('keyboard users reach a panel by Tab and page through it with End', async ({ page }) => {
  const requests = await openDashboard(page, 1280);
  const viewport = page.getByRole('region', { name: 'Recently updated projects, scrollable list' });
  await viewport.focus();
  await expect(viewport).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.locator('.feed-panel').nth(2).locator('.feed-row')).toHaveCount(17);
  await expect(page.locator('.feed-panel').nth(2).locator('.feed-state', { hasText: "That's everything" })).toBeVisible();
  expect(requests['recently-updated']).toEqual(['first', '10']);
});

test('a failed page keeps the rows and offers Retry; the other panels are unaffected', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await stubApi(page);
  await stubFeeds(page, 'activity');
  await openPage(page, '/dashboard', GREETING);
  const activity = page.locator('.feed-panel').nth(1);
  await expect(activity.locator('.timeline-event')).toHaveCount(10);
  await activity.locator('.feed-viewport').evaluate((element) => element.scrollTo(0, element.scrollHeight));
  await expect(activity.getByText("Couldn't load more.")).toBeVisible();
  await expect(activity.locator('.timeline-event')).toHaveCount(10);
  await activity.getByRole('button', { name: 'Retry' }).click();
  await expect(activity.locator('.timeline-event')).toHaveCount(20);
  await expect(page.locator('.feed-panel').nth(0).locator('.feed-row')).toHaveCount(10);
});

test('vendor workspace: the directory sits beside the vendor at 1280 px, and the address and back follow the selection (FR-036)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await stubApi(page);
  await page.route('**/api/vendors?**', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify([
    { id: 'v1', name: 'Sharma Interiors with a deliberately long business name for wrapping', contact_person: 'Ravi Sharma', phone: '98765 43210', archived: false, locations: ['Pune'], availability: 'AVAILABLE', categories: [{ id: 'c1', name: 'Carpentry' }], project_count: 2 },
    { id: 'v2', name: 'AquaFix Plumbing', contact_person: null, phone: '98861 40213', archived: false, locations: ['Bengaluru'], availability: 'AVAILABLE', categories: [{ id: 'c2', name: 'Plumbing' }], project_count: 1 },
  ]) }));
  await page.route('**/api/vendors/v2', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...vendorDetail, id: 'v2', name: 'AquaFix Plumbing' }) }));
  await openPage(page, '/vendors/v1', /Sharma Interiors with a deliberately long business name/);
  const pane = page.getByRole('complementary', { name: 'Vendor directory' });
  await expect(pane).toBeVisible();
  await expect(pane.getByRole('link', { name: /Sharma Interiors/ })).toHaveAttribute('aria-current', 'page');
  await pane.getByRole('link', { name: /AquaFix Plumbing/ }).click();
  await expect(page).toHaveURL(/#\/vendors\/v2$/);
  await expect(pane.getByRole('link', { name: /AquaFix Plumbing/ })).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(page).toHaveURL(/#\/vendors\/v1$/);
  await expectNoSidewaysScroll(page);
});

test('vendor profile alone below 1150 px', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await stubApi(page);
  await openPage(page, '/vendors/v1', /Sharma Interiors with a deliberately long business name/);
  await expect(page.getByRole('complementary', { name: 'Vendor directory' })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
});

// VM-004 T039 (plan, Tests for the redesign): touch scrolling at phone widths. Each swipe is a finger drag sent as raw
// touch events (DevTools Input.dispatchTouchEvent), which Chromium scrolls like a real touch screen; the higher-level
// synthesizeScrollGesture did not scroll in headless Chromium. Emulated touch, not a real device: the manual checklist
// in verification.md covers a phone.
type Cdp = Awaited<ReturnType<ReturnType<Page['context']>['newCDPSession']>>;
async function swipeUp(page: Page, cdp: Cdp, target: ReturnType<Page['locator']>) {
  const box = (await target.boundingBox())!;
  const x = Math.round(box.x + box.width / 2);
  const start = Math.round(box.y + box.height * 0.85);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: start }] });
  for (let step = 1; step <= 12; step += 1) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: start - step * 20 }] });
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(250);
}

for (const width of [375, 390]) {
  test.describe(`touch scrolling at ${width} px`, () => {
    test.use({ hasTouch: true, isMobile: true });

    test('a swipe inside a panel scrolls only that panel and loads its next pages; the others stay on their first page', async ({ page }) => {
      const requests = await openDashboard(page, width, 844);
      const delays = page.locator('.feed-panel').nth(0);
      const viewport = delays.locator('.feed-viewport');
      await viewport.scrollIntoViewIfNeeded();
      const cdp = await page.context().newCDPSession(page);
      const pageBefore = await page.evaluate(() => window.scrollY);
      await swipeUp(page, cdp, viewport);
      expect(await viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      // Inside the panel the swipe moves the list, not the page.
      expect(await page.evaluate(() => window.scrollY)).toBe(pageBefore);
      const end = delays.locator('.feed-state', { hasText: "That's everything" });
      for (let turn = 0; turn < 40 && (await end.count()) === 0; turn += 1) await swipeUp(page, cdp, viewport);
      await expect(end).toBeVisible();
      await expect(delays.locator('.feed-row')).toHaveCount(26);
      expect(requests['delays-issues']).toEqual(['first', '10', '20']);
      expect(requests.activity).toEqual(['first']);
      expect(requests['recently-updated']).toEqual(['first']);
      for (const index of [1, 2]) expect(await page.locator('.feed-viewport').nth(index).evaluate((element) => element.scrollTop)).toBe(0);
      await expectNoSidewaysScroll(page);
    });

    test('another panel pages on its own by touch, and a swipe at the end of a panel carries on to the page', async ({ page }) => {
      const requests = await openDashboard(page, width, 844);
      const cdp = await page.context().newCDPSession(page);
      const updated = page.locator('.feed-viewport').nth(2);
      await updated.scrollIntoViewIfNeeded();
      const end = page.locator('.feed-panel').nth(2).locator('.feed-state', { hasText: "That's everything" });
      for (let turn = 0; turn < 40 && (await end.count()) === 0; turn += 1) await swipeUp(page, cdp, updated);
      await expect(end).toBeVisible();
      expect(requests['recently-updated']).toEqual(['first', '10']);
      expect(requests.activity).toEqual(['first']);
      expect(requests['delays-issues']).toEqual(['first']);
      // The list is at its end, so further swipes scroll the page instead of trapping the finger (overscroll chaining).
      await page.evaluate(() => window.scrollTo(0, window.scrollY - 200));
      const lifted = await page.evaluate(() => window.scrollY);
      await swipeUp(page, cdp, updated);
      await swipeUp(page, cdp, updated);
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(lifted);
    });
  });
}

// VM-004 approved Option A (2026-12-07): the project list is an 8-column table from 1150 px and project cards below,
// two per row from 701 to 1149 px and one on phones, with no sideways scroll anywhere. Illustrative data, including a
// long project name.
const projectRows = [
  ['Prestige Lakeside Habitat — Clubhouse and Amenities Block', 'Prestige Estates', 'Varthur, Bengaluru', 'ACTIVE', 11, 19, 30, 'ONGOING', 0, '2026-12-18'],
  ['Lakeside villa, Whitefield', 'Mr and Mrs Rao', 'Whitefield, Bengaluru', 'ACTIVE', 8, 19, 38, 'DELAYED', 1, '2026-11-21'],
  ['Hebbal apartment interiors', 'Iyer family', 'Hebbal, Bengaluru', 'ACTIVE', 4, 4, 10, 'ONGOING', 1, '2026-11-24'],
  ['JP Nagar residence', null, null, 'PLANNED', 0, 0, 0, 'ONGOING', 0, null],
].map(([name, client, site, status, vendors, done, total, health, overdue, next], i) => ({
  id: `pl${i}`, name, client_name: client, site_location: site, status, archived: false, start_date: '2026-06-01', expected_completion_date: '2027-01-31',
  vendor_count: vendors, progress: { done, total }, health, overdue_count: overdue, next_deadline: next,
}));

async function openProjectList(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await stubApi(page);
  await page.route('**/api/projects?**', (route) => route.fulfill({ json: projectRows, headers: { 'X-Total-Count': '4', 'X-Active-Count': '4', 'X-Archived-Count': '0' } }));
  await openPage(page, '/projects', 'Projects');
  await expect(page.getByRole('button', { name: 'Lakeside villa, Whitefield' })).toBeVisible();
}

for (const width of [1440, 1280, 1150]) {
  test(`project list is an 8-column table that fits at ${width} px`, async ({ page }) => {
    await openProjectList(page, width);
    const table = page.getByRole('table', { name: 'Projects' });
    await expect(table.getByRole('columnheader')).toHaveText(['Project', 'Client', 'Status', 'Dates', 'Vendors', 'Progress', 'Health', 'Milestones']);
    const fit = await page.locator('.project-table').evaluate((wrap) => ({ wrap: wrap.clientWidth, table: wrap.querySelector('table')!.scrollWidth, row: getComputedStyle(wrap.querySelector('tbody tr')!).display }));
    expect(fit.row).toBe('table-row');
    expect(fit.table).toBeLessThanOrEqual(fit.wrap);
    // Every fact is on screen: the last column's target date included.
    await expect(table.getByText('21 Nov 2026')).toBeInViewport();
    await expectNoSidewaysScroll(page);
  });
}

for (const [width, perRow] of [[768, 2], [390, 1], [375, 1]] as const) {
  test(`project list shows cards, ${perRow} per row, at ${width} px`, async ({ page }) => {
    await openProjectList(page, width);
    const cards = await page.locator('.project-table tbody tr').evaluateAll((rows) => rows.map((row) => {
      const box = row.getBoundingClientRect();
      return { x: Math.round(box.x), y: Math.round(box.y), right: Math.round(box.right), display: getComputedStyle(row).display };
    }));
    expect(cards).toHaveLength(4);
    for (const card of cards) expect(card.display).toBe('grid');
    const firstRowCount = cards.filter((card) => card.y === cards[0].y).length;
    expect(firstRowCount).toBe(perRow);
    for (const card of cards) expect(card.right).toBeLessThanOrEqual(width);
    // Every card names each field it shows (the column headings are kept for screen readers).
    const labels = await page.locator('.project-table tbody tr').first().locator('td').evaluateAll((cells) => cells.map((cell) => cell.getAttribute('data-label')));
    expect(labels).toEqual(['Project', 'Client', 'Status', 'Dates', 'Vendors', 'Progress', 'Health', 'Milestones']);
    await expect(page.getByRole('table', { name: 'Projects' }).getByRole('columnheader')).toHaveCount(8);
    await expect(page.getByText('Site not set')).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
}

test('project list keeps search, view, milestone filters, sort, count and opening a project', async ({ page }) => {
  await openProjectList(page, 1150);
  await expect(page.getByPlaceholder('Search name, client or site')).toBeVisible();
  await expect(page.getByRole('radio', { name: /^Active/ })).toBeAttached();
  await expect(page.getByText('Has overdue milestones')).toBeVisible();
  await expect(page.getByText('Has milestones due in the next 7 days')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Apply filters' })).toBeVisible();
  await expect(page.getByLabel('Sort by')).toBeVisible();
  await page.getByRole('button', { name: 'Lakeside villa, Whitefield' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/projects\/pl1$/);
});
