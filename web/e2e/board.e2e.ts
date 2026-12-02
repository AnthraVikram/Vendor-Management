import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, openPage, projectBoard, stubApi } from './fixtures';

// VM-002 T014 (SET-29, SET-30; VM-005-FR-028, FR-034, FR-037): Board journeys in a real browser against stubbed answers.
// Task moves are posted to a fake API; the board reload then returns the moved task in its new status.

type Board = typeof projectBoard;
type Moves = { body: unknown[] };

function withTask(board: Board, id: string, status: string): Board {
  // The fixture's literal types are wider than needed here, so the copy is rebuilt through JSON.
  const copy = JSON.parse(JSON.stringify(board)) as { milestones: { tasks: { id: string; status: string }[] }[]; standalone_tasks: { id: string; status: string }[] };
  for (const task of [...copy.milestones.flatMap((milestone) => milestone.tasks), ...copy.standalone_tasks]) if (task.id === id) task.status = status;
  return copy as unknown as Board;
}

// Answers task moves: `refuse` makes the save fail; otherwise the next board load shows the new status.
async function fakeMoves(page: Page, { refuse = false, progress = { done: 5, total: 9 } } = {}): Promise<Moves> {
  const moves: Moves = { body: [] };
  let board: Board = projectBoard;
  await page.route('**/api/projects/p1/board', (route) => route.fulfill({ json: board }));
  await page.route('**/api/tasks/*/status', async (route) => {
    const body = route.request().postDataJSON() as { status: string };
    moves.body.push(body);
    if (refuse) return route.fulfill({ status: 409, json: { message: 'This milestone is archived.', code: 'MILESTONE_ARCHIVED' } });
    const id = new URL(route.request().url()).pathname.split('/')[3];
    board = withTask(board, id, body.status);
    return route.fulfill({ json: { task: { id, status: body.status }, milestone: null, project_progress: progress } });
  });
  return moves;
}

const card = (page: Page, name: string) => page.getByRole('article', { name });
const group = (page: Page, owner: string, status: string) => page.getByRole('region', { name: `${owner}: ${status}` });

test.describe('the project board (US-03)', () => {
  test('opens on the Board with milestone cards in their derived-status columns (FR-018, SET-29)', async ({ page }) => {
    await stubApi(page);
    await openPage(page, '/projects/p1', 'Lake House');
    await expect(page.getByRole('navigation', { name: 'Project areas' }).getByRole('link', { name: 'Board' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('region', { name: /^Not Started/ }).getByRole('article')).toHaveCount(2);
    await expect(page.getByRole('region', { name: /^In Progress/ }).getByRole('article', { name: 'Electrical, plumbing' })).toBeVisible();
    await expect(page.getByRole('region', { name: /^Completed/ }).getByRole('article', { name: 'Civil works' })).toBeVisible();
    await expect(card(page, 'Electrical, plumbing').getByText('12 days overdue')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Standalone tasks', exact: true })).toBeVisible();
    // Milestone cards are placed by status only: nothing to drag.
    await expect(card(page, 'Civil works')).not.toHaveAttribute('draggable', 'true');
  });

  test('moves a task by keyboard and names it with the project progress when Done (VM-005-FR-028)', async ({ page }) => {
    await stubApi(page);
    const moves = await fakeMoves(page, { progress: { done: 5, total: 9 } });
    await openPage(page, '/projects/p1', 'Lake House');
    const toggle = card(page, 'Electrical, plumbing').getByRole('button', { name: '3 tasks' });
    await toggle.focus();
    await page.keyboard.press('Enter');
    const move = page.getByRole('button', { name: 'Move Concealed wiring, first floor' });
    await move.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu', { name: 'Move Concealed wiring, first floor' })).toBeVisible();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('menuitem', { name: 'Done' })).toBeFocused();
    await page.keyboard.press('Enter');
    expect(moves.body).toEqual([{ status: 'DONE' }]);
    await expect(page.getByRole('status')).toHaveText('Concealed wiring, first floor moved to Done. 5 of 9 tasks done.');
    await expect(group(page, 'Electrical, plumbing', 'Done').getByText('Concealed wiring, first floor')).toBeVisible();
  });

  test('keeps the task where it was with a plain message when the save fails', async ({ page }) => {
    await stubApi(page);
    await fakeMoves(page, { refuse: true });
    await openPage(page, '/projects/p1?tab=board&milestone=m2', 'Lake House');
    await card(page, 'Electrical, plumbing').getByRole('button', { name: 'Move Fix bathroom fittings' }).click();
    await page.getByRole('menuitem', { name: 'In Progress' }).click();
    await expect(page.getByRole('alert')).toHaveText('Fix bathroom fittings could not be moved. It stays in Not Started.');
    await expect(group(page, 'Electrical, plumbing', 'Not Started').getByText('Fix bathroom fittings')).toBeVisible();
  });

  test('moves a task by drag and drop between the groups of its card', async ({ page }) => {
    await stubApi(page);
    const moves = await fakeMoves(page);
    await openPage(page, '/projects/p1?tab=board&milestone=m2', 'Lake House');
    const row = group(page, 'Electrical, plumbing', 'Not Started').getByText('Fix bathroom fittings');
    await row.dragTo(group(page, 'Electrical, plumbing', 'In Progress'));
    expect(moves.body).toEqual([{ status: 'IN_PROGRESS' }]);
    await expect(group(page, 'Electrical, plumbing', 'In Progress').getByText('Fix bathroom fittings')).toBeVisible();
  });

  test('shows "All tasks done" when the project reaches 100%, without changing any status (VM-005-FR-028)', async ({ page }) => {
    await stubApi(page);
    const allDone = { ...projectBoard, progress: { done: 9, total: 9, percent: 100 }, summary: { ...projectBoard.summary, tasks_done: 9 } };
    const posted: string[] = [];
    page.on('request', (request) => {
      if (request.method() !== 'GET' && request.url().includes('/api/')) posted.push(request.url());
    });
    await page.route('**/api/projects/p1/board', (route) => route.fulfill({ json: allDone }));
    await openPage(page, '/projects/p1', 'Lake House');
    await expect(page.getByRole('complementary', { name: 'Project summary' }).getByText('All tasks done')).toBeVisible();
    expect(posted).toEqual([]);
  });
});

test.describe('the board on a phone (SET-29, SET-30; mock-ups F and G)', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

  test('keeps the columns side by side, scrolling inside their row, with chips to jump between them', async ({ page }) => {
    await stubApi(page);
    await openPage(page, '/projects/p1', 'Lake House');
    await expectNoSidewaysScroll(page);
    const columns = page.locator('.board-columns');
    const overflow = await columns.evaluate((element) => ({ scroll: element.scrollWidth, client: element.clientWidth, display: getComputedStyle(element).gridAutoFlow }));
    expect(overflow.display).toBe('column');
    expect(overflow.scroll).toBeGreaterThan(overflow.client);
    await page.getByRole('button', { name: 'In Progress 1' }).tap();
    await expect(card(page, 'Electrical, plumbing')).toBeInViewport();
    await expect(page.locator('table')).toHaveCount(0);
  });

  test('moves a task by touch with the Move menu', async ({ page }) => {
    await stubApi(page);
    const moves = await fakeMoves(page);
    await openPage(page, '/projects/p1?tab=board&milestone=m2', 'Lake House');
    await card(page, 'Electrical, plumbing').getByRole('button', { name: 'Move Fix bathroom fittings' }).tap();
    await page.getByRole('menuitem', { name: 'Done' }).tap();
    expect(moves.body).toEqual([{ status: 'DONE' }]);
    await expect(page.getByRole('status')).toContainText('Fix bathroom fittings moved to Done.');
  });
});

test.describe('List and timeline view (FR-032, SET-28, SET-29)', () => {
  test('lists milestones by target month with the earlier records collapsed and read-only', async ({ page }) => {
    await stubApi(page);
    await openPage(page, '/projects/p1?tab=board&view=list', 'Lake House');
    const table = page.getByRole('table', { name: 'Milestones by target date' });
    await expect(table.getByRole('rowheader')).toHaveText(['September 2026', 'November 2026', 'December 2026', 'No target date']);
    const earlier = page.getByRole('button', { name: 'Earlier timeline records (2)' });
    await expect(earlier).toHaveAttribute('aria-expanded', 'false');
    await earlier.click();
    const records = page.getByRole('region', { name: 'Earlier timeline records (2)' });
    await expect(records.getByRole('link', { name: 'Electrical, plumbing' })).toBeVisible();
    await expect(records.getByRole('button')).toHaveCount(1);
  });

  test('an old Timeline tab link opens this view with the earlier records shown', async ({ page }) => {
    await stubApi(page);
    await openPage(page, '/projects/p1?tab=timeline', 'Lake House');
    await expect(page.getByRole('table', { name: 'Milestones by target date' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Earlier timeline records (2)' })).toHaveAttribute('aria-expanded', 'true');
  });
});
