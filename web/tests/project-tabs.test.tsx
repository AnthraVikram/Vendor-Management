import { act, screen, within } from '@testing-library/react';
import { projectArea } from '../src/pages/project-detail';

// VM-005 T011 (FR-013; US2 scenario 8): the project page shows a summary header, then its areas as labelled tabs. The
// tab is in the address, so it survives a reload and can be linked to. VM-002 (FR-018, SET-17, SET-29) adds the Board
// as the first and default tab and folds the Timeline tab into it, as the List and timeline view with earlier records.

function json(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, statusText: '', headers: { get: () => 'application/json' }, json: async () => body };
}

const project = {
  id: 'p1', name: 'Lake House', status: 'ACTIVE', archived: false, links: [], past_links: [], schedules: [],
  health: 'DELAYED', progress: { done: 3, total: 8 }, overdue_count: 2, upcoming: [],
};

const board = {
  project: { id: 'p1', name: 'Lake House', status: 'ACTIVE', archived: false, expected_completion_date: '2026-12-20' },
  today: '2026-11-01', progress: { done: 3, total: 8, percent: 38 },
  summary: { milestones_total: 3, milestones_completed: 1, overdue_milestones: 1, tasks_total: 8, tasks_done: 3 },
  milestones: [], archived_milestones: [], standalone_tasks: [], archived_tasks: [], recent_changes: [], delays: [], coordination_issues: [],
};

async function openAt(hash: string) {
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo) => {
    const url = String(input);
    if (url === '/api/auth/me') return json(200, { id: 'u1', name: 'Asha Admin', email: 'asha@example.com', role: 'ADMINISTRATOR' });
    if (url === '/api/projects/p1') return json(200, project);
    if (url === '/api/projects/p1/board') return json(200, board);
    if (url.startsWith('/api/projects/p1/timeline')) return json(200, { project: { id: 'p1', name: 'Lake House', archived: false }, items: [], archived_items: [], delays: [], issues: [] });
    return json(200, []);
  }));
  window.location.hash = hash;
  document.body.innerHTML = '<div id="root"></div>';
  vi.resetModules();
  await act(async () => {
    await import('../src/main');
  });
  return screen.findByRole('navigation', { name: 'Project areas' });
}

afterEach(() => vi.restoreAllMocks());

describe('project page tabs (VM-005-FR-013)', () => {
  it('lists every area as a tab, the Board first and open by default (VM-002-FR-018)', async () => {
    const tabs = await openAt('/projects/p1');
    expect(within(tabs).getAllByRole('link').map((link) => link.textContent)).toEqual(['Board', 'Overview', 'Sections', 'Vendors', 'Schedules', 'Client finance', 'Documents', 'History']);
    expect(within(tabs).getByRole('link', { name: 'Board' })).toHaveAttribute('aria-current', 'page');
    expect(within(tabs).getByRole('link', { name: 'Documents' })).toHaveAttribute('href', '#/projects/p1?tab=documents');
  });

  it('opens the tab named in the address, so a reload or a link keeps it', async () => {
    const tabs = await openAt('/projects/p1?tab=history');
    expect(within(tabs).getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { name: 'History' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Overview' })).toBeNull();
  });

  it('switches tab through the address without reloading the project', async () => {
    const tabs = await openAt('/projects/p1');
    await act(async () => {
      window.location.hash = '/projects/p1?tab=vendors';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(within(tabs).getByRole('link', { name: 'Vendors' })).toHaveAttribute('aria-current', 'page');
    expect(await screen.findByRole('heading', { name: 'Past vendors' })).toBeInTheDocument();
    // The breadcrumb keeps the project's name across tabs (FR-008).
    expect(within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText('Lake House')).toBeInTheDocument();
  });

  // VM-002 (SET-28): a link to a timeline item, or to the former Timeline tab, opens the Board, whose List and timeline
  // view shows the earlier records (project-board.test.tsx).
  it('opens the Board for a link to a timeline item or the former Timeline tab', () => {
    expect(projectArea(undefined, 'i1')).toBe('board');
    expect(projectArea('timeline')).toBe('board');
    expect(projectArea('documents', 'i1')).toBe('documents');
    expect(projectArea('nonsense')).toBe('board');
  });

  // VM-002 (SET-30) replaces the side card's legacy item figures with Project progress, At a glance, Client finance and
  // Recent changes, from the milestones and tasks.
  it('shows the project side column beside every tab', async () => {
    await openAt('/projects/p1?tab=documents');
    const summary = await screen.findByLabelText('Project summary');
    expect(await within(summary).findByText('38%')).toBeInTheDocument();
    expect(summary).toHaveTextContent('3 of 8 tasks done');
    expect(summary).toHaveTextContent('1 of 3 milestones completed');
    expect(summary).toHaveTextContent('Overdue milestones1');
    for (const heading of ['Project progress', 'At a glance', 'Client finance', 'Recent changes']) {
      expect(within(summary).getByRole('heading', { name: heading })).toBeInTheDocument();
    }
  });
});
