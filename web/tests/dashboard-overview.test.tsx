import { render, screen, within } from '@testing-library/react';
import { Dashboard } from '../src/pages/dashboard';
import { Projects } from '../src/pages/projects';
import { Vendors } from '../src/pages/vendors';
import { emptyFeeds, json, mockDashboard, overview, summary } from './dashboard-mocks';

// Feature 005 US3 (T030), moved onto the VM-004 dashboard (SET-32, SET-33; SC-005): the greeting, the metric strip, the
// Portfolio column, the recent-changes panels, quick actions and the empty, loading and error states. The Feature 005
// tile and list assertions are replaced by name with the approved T024 layout that supersedes them.

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} unobserve() {} takeRecords() { return []; } });
});

// VM-005 SET-26 (screenshot 122724): the dashboard greets the signed-in person by first name, by the time of day in IST.
describe('dashboard greeting (screenshot 122724)', () => {
  afterEach(() => vi.useRealTimers());
  for (const [utc, part] of [['2026-12-02T03:30:00Z', 'morning'], ['2026-12-02T08:30:00Z', 'afternoon'], ['2026-12-02T13:30:00Z', 'evening']] as const) {
    it(`says good ${part} at ${utc} UTC`, async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(utc));
      mockDashboard();
      render(<Dashboard name="Asha Admin" />);
      expect(await screen.findByRole('heading', { level: 1, name: `Good ${part}, Asha` })).toBeInTheDocument();
    });
  }
  it('keeps the plain title when no name is given', async () => {
    mockDashboard();
    render(<Dashboard />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
  });
});

async function strip() {
  const region = await screen.findByRole('region', { name: 'At a glance' });
  await within(region).findByText('Projects, not archived');
  return within(region);
}

describe('metric strip (VM-004-FR-023 to FR-025)', () => {
  it('shows the four overview counts, the active-vendor count and the money figures, each opening its list, no count twice', async () => {
    mockDashboard();
    render(<Dashboard />);
    const glance = await strip();
    for (const [label, value, href] of [
      ['Projects, not archived', '24', '#/projects?view=active'],
      ['Projects in progress', '14', '#/projects?view=active&progress=in_progress'],
      ['Vendors', '35', '#/vendors'],
      ['Vendors, all', '38', '#/vendors?view=active'],
      ['Vendors, archived', '3', '#/vendors?view=archived'],
      ['Client advances received and not reversed, all projects', '₹57,00,000.00', '#/client-advances?scope=all'],
      ['Client advances received in December 2026 and not reversed', '₹5,00,000.00', '#/client-advances?scope=month'],
    ] as const) {
      const link = glance.getByText(label, { selector: 'a.metric span' }).closest('a')!;
      expect(link).toHaveTextContent(value);
      expect(link).toHaveAttribute('href', href);
    }
    expect(glance.queryAllByText('Projects in progress')).toHaveLength(1);
  });

  it('shows no money figure when the summary has no client_advances (FR-025)', async () => {
    const { client_advances: _money, ...withoutMoney } = summary;
    mockDashboard({ summary: withoutMoney });
    render(<Dashboard />);
    const glance = await strip();
    expect(glance.queryByText(/₹/)).toBeNull();
    expect(glance.queryByText('Client advances')).toBeNull();
  });
});

describe('Portfolio column (VM-004-FR-017, FR-024, FR-026, FR-035)', () => {
  it('draws health and projects by status from the existing figures, each part opening its list, with the archived count', async () => {
    mockDashboard();
    render(<Dashboard />);
    const portfolio = within(await screen.findByRole('region', { name: 'Portfolio' }));
    expect(await portfolio.findByRole('link', { name: /Delayed\s*3\s*13%/ })).toHaveAttribute('href', '#/projects?view=active&health=DELAYED');
    expect(portfolio.getByRole('link', { name: /Ongoing\s*17\s*71%/ })).toBeInTheDocument();
    expect(portfolio.getByRole('link', { name: /Active\s*15\s*63%/ })).toHaveAttribute('href', '#/projects?status=ACTIVE');
    expect(portfolio.getByRole('link', { name: /On hold\s*1/ })).toHaveAttribute('href', '#/projects?status=ON_HOLD');
    expect(portfolio.getByRole('link', { name: /Archived projects\s*6/ })).toHaveAttribute('href', '#/projects?view=archived');
  });

  it('lists the lowest-progress projects with "N of M tasks done", percentage and health, linking to all projects', async () => {
    mockDashboard();
    render(<Dashboard />);
    const portfolio = within(await screen.findByRole('region', { name: 'Portfolio' }));
    const lake = await portfolio.findByRole('link', { name: /Lake House/ });
    expect(lake).toHaveAttribute('href', '#/projects/p1');
    expect(lake).toHaveTextContent('19 of 38 tasks done · 50%');
    expect(lake).toHaveTextContent('Delayed');
    expect(portfolio.getByRole('link', { name: 'All projects' })).toHaveAttribute('href', '#/projects?sort=progress');
    expect(overview.progress).toHaveLength(2);
  });
});

describe('quick actions (US3-5, FR-024)', () => {
  it('offers Add vendor and Add project, each opening its page with the form open', async () => {
    mockDashboard();
    render(<Dashboard />);
    await strip();
    expect(screen.getByRole('link', { name: 'Add vendor' })).toHaveAttribute('href', '#/vendors?add=1');
    expect(screen.getByRole('link', { name: 'Add project' })).toHaveAttribute('href', '#/projects?add=1');
  });

  it('opens the vendor and project forms when asked for by the link', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(200, [])));
    const { unmount } = render(<Vendors openVendor={() => undefined} add />);
    expect(await screen.findByRole('form', { name: 'Add vendor' })).toBeInTheDocument();
    unmount();
    render(<Projects openProject={() => undefined} add />);
    expect(await screen.findByRole('form', { name: 'Add project' })).toBeInTheDocument();
  });

  it('opens the view a dashboard link asks for, over the remembered one', async () => {
    window.localStorage.setItem('vm.list.projects', JSON.stringify({ sort: 'name', view: 'archived' }));
    const fetchMock = vi.fn(async (_input: RequestInfo) => json(200, []));
    vi.stubGlobal('fetch', fetchMock);
    render(<Projects openProject={() => undefined} view="active" />);
    await screen.findByText(/No projects have been created yet/);
    const first = fetchMock.mock.calls.map(([url]) => String(url)).find((url) => url.startsWith('/api/projects'))!;
    expect(new URLSearchParams(first.split('?')[1]).has('view')).toBe(false);
    window.localStorage.clear();
  });
});

describe('empty, loading and error states (US3-6)', () => {
  it('explains each empty part and offers the action that fills it', async () => {
    mockDashboard({ overview: { ...overview, progress: [] }, feeds: emptyFeeds });
    render(<Dashboard />);
    const portfolio = within(await screen.findByRole('region', { name: 'Portfolio' }));
    expect(await portfolio.findByText(/No projects are in progress yet/)).toBeInTheDocument();
    expect(portfolio.getByRole('link', { name: 'Add a project' })).toHaveAttribute('href', '#/projects?add=1');
    expect(await screen.findByText('No delays or coordination issues yet')).toBeInTheDocument();
    expect(screen.getByText(/No project has been changed yet/)).toBeInTheDocument();
    expect(screen.getByText(/Nothing has been recorded yet/)).toBeInTheDocument();
  });

  it('shows placeholders while loading, and a plain message when the overview cannot load', async () => {
    let release: () => void = () => undefined;
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url === '/api/dashboard/overview') return new Promise((resolve) => { release = () => resolve(json(500, { message: 'boom' })); });
      if (url === '/api/dashboard/summary') return Promise.resolve(json(200, summary));
      if (url.startsWith('/api/dashboard/feeds/')) return Promise.resolve(json(200, { items: [], next_cursor: null }));
      return Promise.resolve(json(200, { today: '2026-12-03', milestones: [], attention_projects: [] }));
    }));
    render(<Dashboard />);
    expect(screen.getByLabelText('Loading recent activity')).toHaveAttribute('aria-busy', 'true');
    release();
    expect(await screen.findByText('The action did not complete. Please try again.')).toBeInTheDocument();
  });
});
