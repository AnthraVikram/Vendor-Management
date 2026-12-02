import { expect, type Page } from '@playwright/test';

// VM-005 T002: every /api call the pages make is answered here, in the browser. No server, no database.

type Role = 'ADMINISTRATOR' | 'OFFICE_TEAM' | 'ACCOUNTANT';
const asha = { id: 'u1', name: 'Asha Admin' };
const stamp = '2026-11-10T05:00:00.000Z';
const history = { record: { created_at: stamp, created_by: asha, updated_at: stamp, updated_by: asha }, entries: [] };

const vendorRow = {
  id: 'v1', name: 'Sharma Interiors with a deliberately long business name for wrapping', contact_person: 'Ravi Sharma', phone: '98765 43210',
  archived: false, locations: ['Pune'], availability: 'AVAILABLE', categories: [{ id: 'c1', name: 'Carpentry' }], project_count: 2,
};
const vendorDetail = {
  ...vendorRow, alternate_phone: null, email: 'ravi@example.com', address: 'Pune', services: ['Wardrobes'], materials: ['Plywood'], team_size: 6,
  manpower_note: null, gst_registered: false, gstin: null, gst_legal_name: null, rates: [], notes: [], current_rating: null, import_run: null,
  links: [{ id: 'l1', project_id: 'p1', project_name: 'Lake House', project_status: 'ACTIVE', project_archived: false, role_on_project: 'Lead carpenter', scope_of_work: 'Wardrobes', note: null, assignment_status: 'IN_PROGRESS' }],
  past_links: [],
};
const projectRow = {
  id: 'p1', name: 'Lake House', client_name: 'Mehta Family', site_location: 'Pune', status: 'ACTIVE', archived: false, start_date: '2026-11-01',
  expected_completion_date: '2026-12-20', vendor_count: 1, progress: { done: 3, total: 8 }, health: 'DELAYED', overdue_count: 2, next_deadline: '2026-12-01',
};
const projectDetail = {
  ...projectRow, description: 'Lakeside home', after_completion_count: 0, completed_on: null, upcoming: [],
  links: [{ id: 'l1', vendor_id: 'v1', vendor_name: 'Sharma Interiors', vendor_phone: '98765 43210', vendor_contact_person: 'Ravi Sharma', vendor_categories: [{ id: 'c1', name: 'Carpentry' }], vendor_archived: false, role_on_project: 'Lead carpenter', scope_of_work: 'Wardrobes', note: null, assignment_status: 'IN_PROGRESS' }],
  past_links: [], schedules: [], sections: [], removed_sections: [], sections_version: 'v1',
};
const timeline = { project: { id: 'p1', name: 'Lake House', archived: false }, items: [], archived_items: [], delays: [], coordination_issues: [] };
const finance = {
  project: { id: 'p1', name: 'Lake House', client_name: 'Mehta Family', archived: false }, quotation: null, approvals: [], purchase_orders: [], current_po: null, current_po_text: null,
  receipts: [], summary: { approved_amount: null, approved_revision_number: null, verified_receipts: '0.00', outstanding: null, overpaid: null, basis_text: null, not_available_reason: 'Not available: no approved amount', counted_receipt_ids: [] },
  pending_verification: [],
};
const staff = {
  accounts: [
    { id: 'u1', name: 'Asha Admin', email: 'admin@example.com', email_verified: true, phone: null, phone_verified: false, role: 'ADMINISTRATOR', revoked: false, status: 'ACTIVE', marks: [], has_picture: false },
    { id: 'u2', name: 'Omar Office', email: 'office@example.com', email_verified: false, phone: null, phone_verified: false, role: 'OFFICE_TEAM', revoked: false, status: 'ACTIVE', marks: ['AWAITING_VERIFICATION'], has_picture: false },
  ],
  invitations: [
    { id: 'i1', contact_kind: 'EMAIL', contact_value: 'nina@example.com', role: 'OFFICE_TEAM', status: 'PENDING', expires_at: '2026-12-09T05:00:00.000Z', invited_by: asha },
    { id: 'i2', contact_kind: 'EMAIL', contact_value: 'old@example.com', role: 'ACCOUNTANT', status: 'REPLACED', expires_at: '2026-11-20T05:00:00.000Z', invited_by: null },
  ],
  needs_attention: [],
};
const dashboard = { today: '2026-11-10', items: [], attention_projects: [], overdue: [], due_soon: [], missing_update: [], recent_delays_and_issues: [] };
const summary = { vendors: { active: 2 }, projects: { PLANNED: 1, ACTIVE: 3, ON_HOLD: 1, COMPLETED: 2 }, projects_archived: 1 };
const overview = {
  counts: { vendors_all: 3, vendors_archived: 1, projects_not_archived: 7, projects_in_progress: 2, projects_archived: 1 },
  progress: [{ id: 'p1', name: 'Lake House', status: 'ACTIVE', health: 'ONGOING', done: 3, total: 8, percent: 38 }],
  recently_updated: [{ id: 'p1', name: 'Lake House', status: 'ACTIVE', updated_at: stamp }],
  recent_activity: [],
};

function answer(path: string, role: Role, signedIn: boolean): [number, unknown] {
  if (path === '/api/auth/me') {
    if (!signedIn) return [401, { message: 'Sign in required.' }];
    return [200, { id: 'u1', name: 'Asha Admin', email: 'admin@example.com', role, created_at: '2026-10-01T05:00:00.000Z', mode: 'ACTIVE', contacts: { email: 'admin@example.com', email_verified: true, phone: '+919876543210', phone_verified: true }, picture_url: null }];
  }
  const routes: Record<string, unknown> = {
    '/api/dashboard': dashboard,
    '/api/dashboard/summary': summary,
    '/api/dashboard/overview': overview,
    '/api/vendors': [vendorRow],
    '/api/vendors/v1': vendorDetail,
    '/api/projects': [projectRow],
    '/api/projects/p1': projectDetail,
    '/api/projects/p1/timeline': timeline,
    '/api/projects/p1/client-finance': finance,
    '/api/projects/p1/documents': [],
    '/api/vendors/v1/documents': [],
    '/api/staff': staff,
    '/api/history': history,
    '/api/search': { vendors: [], projects: [] },
  };
  return path in routes ? [200, routes[path]] : [200, []];
}

export async function stubApi(page: Page, { role = 'ADMINISTRATOR' as Role, signedIn = true } = {}) {
  await page.route('**/api/**', async (route) => {
    const [status, body] = answer(new URL(route.request().url()).pathname, role, signedIn);
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
}

// Every page reachable today (SC-004), and what shows once it has loaded.
// The dashboard's heading is a greeting by the time of day (screenshot 122724).
export const GREETING = /^Good (morning|afternoon|evening), Asha$/;

export const SIGNED_IN_PAGES: { name: string; hash: string; ready: string | RegExp }[] = [
  { name: 'dashboard', hash: '/dashboard', ready: GREETING },
  { name: 'client advances', hash: '/client-advances', ready: 'Client advances received and not reversed, all projects' },
  { name: 'vendors', hash: '/vendors', ready: 'Vendors' },
  { name: 'vendor detail', hash: '/vendors/v1', ready: 'Sharma Interiors with a deliberately long business name for wrapping' },
  { name: 'vendor import', hash: '/vendors/import', ready: 'Import vendors' },
  { name: 'import history', hash: '/vendor-imports', ready: 'Import history' },
  { name: 'projects', hash: '/projects', ready: 'Projects' },
  { name: 'project overview', hash: '/projects/p1', ready: 'Lake House' },
  { name: 'project sections', hash: '/projects/p1?tab=sections', ready: 'Lake House' },
  { name: 'project vendors', hash: '/projects/p1?tab=vendors', ready: 'Lake House' },
  { name: 'project schedules', hash: '/projects/p1?tab=schedules', ready: 'Lake House' },
  { name: 'project client finance', hash: '/projects/p1?tab=finance', ready: 'Lake House' },
  { name: 'project documents', hash: '/projects/p1?tab=documents', ready: 'Lake House' },
  { name: 'project timeline', hash: '/projects/p1?tab=timeline', ready: 'Lake House' },
  { name: 'project history', hash: '/projects/p1?tab=history', ready: 'Lake House' },
  { name: 'staff', hash: '/staff', ready: 'Staff' },
  { name: 'profile', hash: '/profile', ready: 'Profile' },
];

export const SIGNED_OUT_PAGES: { name: string; hash: string; ready: string }[] = [
  { name: 'sign-in', hash: '/vendors', ready: 'Sign in' },
  { name: 'forgot password', hash: '/forgot-password', ready: 'Forgot your password?' },
  { name: 'accept invitation', hash: '/accept-invitation', ready: 'Accept your invitation' },
];

export const WIDTHS = [375, 390, 768, 1280];

export async function openPage(page: Page, hash: string, ready: string | RegExp) {
  await page.goto(`/#${hash}`);
  await expect(page.getByRole('heading', { level: 1, name: ready })).toBeVisible();
}

export async function expectNoSidewaysScroll(page: Page) {
  const { scroll, client } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(scroll, 'page scrolls sideways').toBeLessThanOrEqual(client);
}
