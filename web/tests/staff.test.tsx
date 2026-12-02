import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StaffPage } from '../src/pages/staff';

// VM-001-FR-036: GET /api/staff carries accounts with statuses and marks, and invitations.
const account = (id: string, name: string, email: string, role: string, revoked: boolean, marks: string[] = []) => ({
  id, name, email, email_verified: true, phone: null, phone_verified: false, role, revoked, status: revoked ? 'REVOKED' : 'ACTIVE', marks, has_picture: false,
});
const people = [
  account('u1', 'Asha Admin', 'admin@example.com', 'ADMINISTRATOR', false),
  account('u2', 'Omar Office', 'office@example.com', 'OFFICE_TEAM', false),
  account('u3', 'Ravi Accounts', 'accounts@example.com', 'ACCOUNTANT', true),
];
const invitations = [
  { id: 'i1', contact_kind: 'EMAIL', contact_value: 'nina@example.com', role: 'OFFICE_TEAM', status: 'PENDING', expires_at: '2026-12-09T05:00:00.000Z', invited_by: { id: 'u1', name: 'Asha Admin' } },
  { id: 'i2', contact_kind: 'MOBILE', contact_value: '+919876543210', role: 'ACCOUNTANT', status: 'EXPIRED', expires_at: '2026-11-20T05:00:00.000Z', invited_by: null },
  { id: 'i3', contact_kind: 'EMAIL', contact_value: 'old@example.com', role: 'ACCOUNTANT', status: 'REPLACED', expires_at: '2026-11-20T05:00:00.000Z', invited_by: null },
];
const list = { accounts: people, invitations, needs_attention: [] as string[] };

function json(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, headers: { get: () => 'application/json' }, json: async () => body };
}

function mockFetch(patchStatus = 200, patchBody: unknown = {}) {
  const fetchMock = vi.fn(async (_input: RequestInfo, init?: RequestInit) => {
    if (init?.method === 'PATCH' || init?.method === 'POST') return json(patchStatus, patchBody);
    return json(200, list);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function patches(fetchMock: ReturnType<typeof mockFetch>) {
  return fetchMock.mock.calls
    .filter((call) => (call[1] as RequestInit | undefined)?.method === 'PATCH')
    .map((call) => ({ url: String(call[0]), body: JSON.parse(String((call[1] as RequestInit).body)) }));
}

function getCalls(fetchMock: ReturnType<typeof mockFetch>) {
  return fetchMock.mock.calls.filter((call) => !(call[1] as RequestInit | undefined)?.method).length;
}

async function row(name: string) {
  const heading = await screen.findByText(name);
  return heading.closest('article') as HTMLElement;
}

describe('staff page', () => {
  it('shows readable roles and status, and no role control on the caller\'s own row', async () => {
    mockFetch();
    render(<StaffPage currentUserId="u1" />);
    const own = await row('Asha Admin');
    expect(within(own).getByText('Role: Administrator')).toBeInTheDocument();
    expect(within(own).getByText('Active')).toBeInTheDocument();
    expect(within(own).queryByRole('combobox', { name: /role for/i })).toBeNull();
    const office = await row('Omar Office');
    expect(within(office).getByText('Role: Office Team')).toBeInTheDocument();
    expect(within(office).getByRole('combobox', { name: 'Role for Omar Office' })).toBeInTheDocument();
    const revoked = await row('Ravi Accounts');
    expect(within(revoked).getByText('Role: Accountant')).toBeInTheDocument();
    expect(within(revoked).getByText('Revoked')).toBeInTheDocument();
    expect(screen.queryByText('OFFICE_TEAM')).toBeNull();
  });

  it('changes another person\'s role and reloads the list', async () => {
    const fetchMock = mockFetch();
    render(<StaffPage currentUserId="u1" />);
    const office = await row('Omar Office');
    await userEvent.selectOptions(within(office).getByRole('combobox', { name: 'Role for Omar Office' }), 'ACCOUNTANT');
    await userEvent.click(within(office).getByRole('button', { name: 'Save role' }));
    expect(patches(fetchMock)).toEqual([{ url: '/api/staff/u2', body: { role: 'ACCOUNTANT' } }]);
    expect(getCalls(fetchMock)).toBeGreaterThan(1);
  });

  it('sets another person\'s password', async () => {
    const fetchMock = mockFetch();
    render(<StaffPage currentUserId="u1" />);
    const office = await row('Omar Office');
    await userEvent.type(within(office).getByLabelText('New password for Omar Office'), 'newpass12');
    await userEvent.click(within(office).getByRole('button', { name: 'Set password' }));
    expect(patches(fetchMock)).toEqual([{ url: '/api/staff/u2', body: { password: 'newpass12' } }]);
  });

  it('restores a revoked account, with and without a new password', async () => {
    const fetchMock = mockFetch();
    render(<StaffPage currentUserId="u1" />);
    let revoked = await row('Ravi Accounts');
    await userEvent.click(within(revoked).getByRole('button', { name: 'Restore' }));
    revoked = await row('Ravi Accounts');
    await userEvent.type(within(revoked).getByLabelText('Password on restore for Ravi Accounts'), 'backagain1');
    await userEvent.click(within(revoked).getByRole('button', { name: 'Restore' }));
    expect(patches(fetchMock)).toEqual([
      { url: '/api/staff/u3', body: { revoked: false } },
      { url: '/api/staff/u3', body: { revoked: false, password: 'backagain1' } },
    ]);
  });

  it('shows the API error message when a change is refused', async () => {
    mockFetch(409, { code: 'LAST_ADMINISTRATOR', message: 'The firm must keep one active administrator.' });
    render(<StaffPage currentUserId="u1" />);
    const office = await row('Omar Office');
    await userEvent.selectOptions(within(office).getByRole('combobox', { name: 'Role for Omar Office' }), 'ACCOUNTANT');
    await userEvent.click(within(office).getByRole('button', { name: 'Save role' }));
    expect(await screen.findByText('The firm must keep one active administrator.')).toBeInTheDocument();
  });
});

// VM-001 T015 and T033 (US-05; SET-21, SET-22; FR-036; AUD-15.7; DEC-24(b); VM-005-FR-003, FR-020).
describe('staff invitations and statuses (VM-001)', () => {
  function posts(fetchMock: ReturnType<typeof mockFetch>) {
    return fetchMock.mock.calls
      .filter((call) => (call[1] as RequestInit | undefined)?.method === 'POST')
      .map((call) => ({ url: String(call[0]), body: (call[1] as RequestInit).body ? JSON.parse(String((call[1] as RequestInit).body)) : null }));
  }

  it('invites by email or mobile with a role, and offers no direct account creation', async () => {
    const fetchMock = mockFetch(201, {});
    render(<StaffPage currentUserId="u1" />);
    await row('Omar Office');
    expect(screen.queryByRole('form', { name: 'Create an account' })).toBeNull();
    expect(screen.queryByLabelText('Password')).toBeNull();
    const form = screen.getByRole('form', { name: 'Invite a staff member' });
    await userEvent.selectOptions(within(form).getByLabelText('Invite by'), 'MOBILE');
    await userEvent.type(within(form).getByLabelText('Mobile number'), '98765 43210');
    await userEvent.selectOptions(within(form).getByLabelText('Role'), 'ACCOUNTANT');
    await userEvent.click(within(form).getByRole('button', { name: 'Send invitation' }));
    expect(posts(fetchMock)).toEqual([{ url: '/api/staff/invitations', body: { contact_kind: 'MOBILE', contact: '98765 43210', role: 'ACCOUNTANT' } }]);
    expect(await screen.findByText('Invitation sent to 98765 43210.')).toBeInTheDocument();
  });

  it('shows each invitation status in words, and offers a fresh invitation and a confirmed revoke only where allowed', async () => {
    const fetchMock = mockFetch();
    render(<StaffPage currentUserId="u1" />);
    const pending = (await screen.findByText('nina@example.com')).closest('li') as HTMLElement;
    const expired = screen.getByText('+919876543210').closest('li') as HTMLElement;
    const replaced = screen.getByText('old@example.com').closest('li') as HTMLElement;
    expect(within(pending).getByText('Pending invitation')).toBeInTheDocument();
    expect(within(expired).getByText('Expired invitation')).toBeInTheDocument();
    expect(within(replaced).getByText('Replaced')).toBeInTheDocument();
    expect(within(expired).queryByRole('button', { name: 'Revoke invitation' })).toBeNull();
    expect(within(replaced).queryByRole('button', { name: 'Revoke invitation' })).toBeNull();
    expect(within(replaced).queryByRole('button', { name: 'Issue fresh invitation' })).toBeNull();

    await userEvent.click(within(expired).getByRole('button', { name: 'Issue fresh invitation' }));
    await userEvent.click(within(pending).getByRole('button', { name: 'Revoke invitation' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('stops working');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revoke invitation' }));
    expect(posts(fetchMock)).toEqual([
      { url: '/api/staff/invitations/i2/replace', body: null },
      { url: '/api/staff/invitations/i1/revoke', body: null },
    ]);
  });

  it('shows account marks and lists active accounts that need attention', async () => {
    list.accounts = [...people, account('u4', 'Nisha New', 'nisha@example.com', 'OFFICE_TEAM', false, ['AWAITING_VERIFICATION', 'REQUIRES_CONTACT_CORRECTION'])];
    list.needs_attention = ['u4'];
    try {
      mockFetch();
      render(<StaffPage currentUserId="u1" />);
      const nisha = await row('Nisha New');
      expect(within(nisha).getByText('Awaiting verification')).toBeInTheDocument();
      expect(within(nisha).getByText('Requires contact correction')).toBeInTheDocument();
      const attention = screen.getByRole('heading', { name: 'Needs attention' }).closest('.section') as HTMLElement;
      expect(attention).toHaveTextContent('Nisha New: Awaiting verification, Requires contact correction');
    } finally {
      list.accounts = people;
      list.needs_attention = [];
    }
  });

  it('corrects another person\'s contact by code, and offers no name change for them (DEC-24(b), SET-24)', async () => {
    const fetchMock = mockFetch(202, {});
    render(<StaffPage currentUserId="u1" />);
    const office = await row('Omar Office');
    expect(within(office).queryByLabelText(/name for/i)).toBeNull();
    await userEvent.selectOptions(within(office).getByLabelText('Contact type for Omar Office'), 'MOBILE');
    await userEvent.type(within(office).getByLabelText('New contact for Omar Office'), '91111 22222');
    await userEvent.click(within(office).getByRole('button', { name: 'Send code' }));
    expect(posts(fetchMock)).toEqual([{ url: '/api/staff/u2/contacts', body: { kind: 'MOBILE', value: '91111 22222' } }]);
    expect(await screen.findByText('Code sent to the new mobile number. It becomes active when Omar Office enters it.')).toBeInTheDocument();
  });
});

// VM-001 T046: Administrators read each account's and invitation's history on the staff page.
describe('staff and invitation history (VM-001 T046)', () => {
  it('opens the history of an account and of an invitation', async () => {
    const stamp = { created_at: '2026-12-01T05:00:00.000Z', created_by: { id: 'u1', name: 'Asha Admin' }, updated_at: '2026-12-01T05:00:00.000Z', updated_by: { id: 'u1', name: 'Asha Admin' } };
    const fetchMock = vi.fn(async (input: RequestInfo) =>
      String(input).startsWith('/api/history')
        ? json(200, { record: stamp, entries: [{ id: 'h1', action: 'EMERGENCY_PASSWORD_RESET', changes: {}, details: {}, created_at: stamp.created_at, created_by: { id: null, name: 'ICON Emergency Recovery' } }] })
        : json(200, list),
    );
    vi.stubGlobal('fetch', fetchMock);
    render(<StaffPage currentUserId="u1" />);
    const office = await row('Omar Office');
    await userEvent.click(within(within(office).getByRole('region', { name: 'History of Omar Office' })).getByRole('button', { name: 'Show history' }));
    const pending = screen.getByText('nina@example.com').closest('li') as HTMLElement;
    await userEvent.click(within(within(pending).getByRole('region', { name: 'History of the invitation to nina@example.com' })).getByRole('button', { name: 'Show history' }));
    const urls = fetchMock.mock.calls.map((call) => String(call[0]));
    expect(urls).toContain('/api/history?staff_user_id=u2');
    expect(urls).toContain('/api/history?staff_invitation_id=i1');
    expect(within(office).getByText('Emergency password reset')).toBeInTheDocument();
    expect(within(office).getByText(/ICON Emergency Recovery/)).toBeInTheDocument();
  });
});
