// VM-004 dashboard test data: the routes the dashboard reads, answered by URL. Every name and figure is illustrative.

export function json(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, statusText: '', headers: { get: (name: string) => (name.toLowerCase() === 'content-type' ? 'application/json' : null) }, json: async () => body };
}

export const summary = {
  vendors: { active: 35 },
  projects: { PLANNED: 4, ACTIVE: 15, ON_HOLD: 1, COMPLETED: 4 },
  projects_archived: 6,
  client_advances: {
    standing_total: '57,00,000.00',
    received_this_month: '5,00,000.00',
    month: '2026-12',
    labels: { standing_total: 'Client advances received and not reversed, all projects', received_this_month: 'Client advances received in December 2026 and not reversed' },
  },
};

export const overview = {
  counts: { vendors_all: 38, vendors_archived: 3, projects_not_archived: 24, projects_in_progress: 14, projects_archived: 6 },
  health: { ONGOING: 17, DELAYED: 3, COMPLETED: 4 },
  progress: [
    { id: 'p5', name: 'JP Nagar residence', status: 'ACTIVE', health: 'ONGOING', done: 0, total: 6, percent: 0 },
    { id: 'p1', name: 'Lake House', status: 'ACTIVE', health: 'DELAYED', done: 19, total: 38, percent: 50 },
  ],
};

const vendor = (id: string, name: string) => ({ id, name, archived: false });
const sri = vendor('v1', 'Sri Electricals');
const aqua = vendor('v2', 'AquaFix Plumbing');
const lake = { id: 'p1', name: 'Lake House' };
const hebbal = { id: 'p2', name: 'Hebbal apartment' };

function milestone(id: string, name: string, group: string | null, target: string | null, project: typeof lake, responsible: { kind: string; vendors: typeof sri[]; label: string }, extra: Record<string, unknown> = {}) {
  return { id, name, target_date: target, status: 'NOT_STARTED', progress: { done: 0, total: 2, percent: 0 }, overdue_days: null, group, project, responsible, last_task_change_at: null, ...extra };
}
const vendors = (...list: typeof sri[]) => ({ kind: 'VENDORS', vendors: list, label: list.map((v) => v.name).join(', ') });
const firm = { kind: 'FIRM_TEAM', vendors: [], label: 'Firm team' };
const none = { kind: 'NONE', vendors: [], label: 'None' };

export const milestones = [
  milestone('m1', 'Electrical, plumbing', 'OVERDUE', '2026-11-21', lake, vendors(aqua, sri), { status: 'IN_PROGRESS', overdue_days: 12, progress: { done: 3, total: 5, percent: 60 }, last_task_change_at: '2026-12-02T10:00:00.000Z' }),
  milestone('m2', 'False ceiling', 'OVERDUE', '2026-11-24', hebbal, firm, { status: 'IN_PROGRESS', overdue_days: 9, progress: { done: 1, total: 4, percent: 25 }, last_task_change_at: '2026-12-03T05:00:00.000Z' }),
  milestone('m3', 'Site measurement sign-off', 'DUE_TODAY', '2026-12-03', lake, firm),
  milestone('m4', 'Modular kitchen', 'COMING_SOON', '2026-12-08', lake, vendors(sri)),
  milestone('m5', 'Painting', 'UPCOMING', '2026-12-30', hebbal, none),
  milestone('m6', 'Handover', null, null, lake, none),
];

export const attention = [
  { id: 'p1', name: 'Lake House', health: 'DELAYED', progress: { done: 19, total: 38, percent: 50 }, overdue_count: 1, reasons: [{ type: 'PAST_EXPECTED_COMPLETION' }, { type: 'OVERDUE_MILESTONES', count: 1 }] },
  { id: 'p2', name: 'Hebbal apartment', health: 'ONGOING', progress: { done: 4, total: 10, percent: 40 }, overdue_count: 1, reasons: [{ type: 'OVERDUE_MILESTONES', count: 1 }] },
];

export const dashboardBody = (overrides: Record<string, unknown> = {}) => ({ today: '2026-12-03', milestones, attention_projects: attention, ...overrides });

export const feeds: Record<string, { items: unknown[]; next_cursor: string | null }> = {
  'delays-issues': {
    items: [
      { kind: 'DELAY', id: 'd1', text: 'Fittings delivery slipped to 9 Dec', project: lake, level: 'MILESTONE', milestone: { id: 'm1', name: 'Electrical, plumbing' }, task: null, vendors: [], earlier_record: null, created_at: '2026-12-03T05:12:00.000Z', created_by: { id: 'u1', name: 'Anita Rao' } },
      { kind: 'COORDINATION_ISSUE', id: 'i1', text: 'Plumbing stack and riser clash', project: lake, level: 'TASK', milestone: { id: 'm1', name: 'Electrical, plumbing' }, task: { id: 't1', name: 'Conduit routing' }, vendors: [aqua, sri], earlier_record: null, created_at: '2026-12-03T03:45:00.000Z', created_by: { id: 'u2', name: 'Ravi Kumar' } },
    ],
    next_cursor: null,
  },
  activity: {
    items: [
      { id: 'h1', action: 'SECTION_ASSIGNED', target: { kind: 'project', id: 'p1', name: 'Lake House' }, changes: {}, details: {}, created_at: '2026-12-03T05:50:00.000Z', created_by: { id: 'u1', name: 'Anita Rao' } },
      { id: 'h2', action: 'ARCHIVED', target: { kind: 'vendor', id: 'v9', name: 'Metro Scaffolding' }, changes: {}, details: {}, created_at: '2026-12-02T04:25:00.000Z', created_by: { id: 'u2', name: 'Ravi Kumar' } },
    ],
    next_cursor: null,
  },
  'recently-updated': {
    items: [{ id: 'p1', name: 'Lake House', status: 'ACTIVE', updated_at: '2026-12-03T05:48:00.000Z', progress: { done: 19, total: 38, percent: 50 }, health: 'DELAYED' }],
    next_cursor: null,
  },
};

export const emptyFeeds = { 'delays-issues': { items: [], next_cursor: null }, activity: { items: [], next_cursor: null }, 'recently-updated': { items: [], next_cursor: null } };

export function mockDashboard(options: { dashboard?: unknown; summary?: unknown; overview?: unknown; overviewStatus?: number; feeds?: Record<string, unknown> } = {}) {
  const fetchMock = vi.fn(async (input: RequestInfo) => {
    const url = String(input);
    if (url === '/api/dashboard') return json(200, options.dashboard ?? dashboardBody());
    if (url === '/api/dashboard/summary') return json(200, options.summary ?? summary);
    if (url === '/api/dashboard/overview') return json(options.overviewStatus ?? 200, options.overview ?? overview);
    const feed = url.match(/^\/api\/dashboard\/feeds\/([a-z-]+)/);
    if (feed) return json(200, (options.feeds ?? feeds)[feed[1]]);
    return json(200, []);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
