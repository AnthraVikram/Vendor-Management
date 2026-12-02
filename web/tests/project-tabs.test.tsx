import { act, screen, within } from '@testing-library/react';
import { projectArea } from '../src/pages/project-detail';

// VM-005 T011 (FR-013; US2 scenario 8): the project page shows a summary header, then its existing areas as labelled
// tabs. The tab is in the address, so it survives a reload and can be linked to. VM-002 adds the Board tab.

function json(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, statusText: '', headers: { get: () => 'application/json' }, json: async () => body };
}

const project = {
  id: 'p1', name: 'Lake House', status: 'ACTIVE', archived: false, links: [], past_links: [], schedules: [],
  health: 'DELAYED', progress: { done: 3, total: 8 }, overdue_count: 2, upcoming: [],
};

async function openAt(hash: string) {
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo) => {
    const url = String(input);
    if (url === '/api/auth/me') return json(200, { id: 'u1', name: 'Asha Admin', email: 'asha@example.com', role: 'ADMINISTRATOR' });
    if (url === '/api/projects/p1') return json(200, project);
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
  it('lists every existing area as a tab, Overview first until VM-002 adds the Board', async () => {
    const tabs = await openAt('/projects/p1');
    expect(within(tabs).getAllByRole('link').map((link) => link.textContent)).toEqual(['Overview', 'Sections', 'Vendors', 'Schedules', 'Client finance', 'Documents', 'Timeline', 'History']);
    expect(within(tabs).getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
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

  it('opens the Timeline tab for a link to a timeline item', () => {
    expect(projectArea(undefined, 'i1')).toBe('timeline');
    expect(projectArea('documents', 'i1')).toBe('documents');
    expect(projectArea('nonsense')).toBe('overview');
  });

  it('shows the summary header above the tabs on every tab', async () => {
    await openAt('/projects/p1?tab=documents');
    const summary = await screen.findByLabelText('Project summary');
    expect(summary).toHaveTextContent('3 of 8 items done');
    expect(summary).toHaveTextContent('Health: Delayed');
    expect(summary).toHaveTextContent('2 overdue items');
  });
});
