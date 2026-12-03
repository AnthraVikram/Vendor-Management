import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// VM-005 US1 (T007, T009): one near-black top bar replaces the sidebar. It carries the product mark, Dashboard,
// Projects, Vendors (and Staff for Administrators) with the current one marked, global search and the profile control.
// At phone width a menu control opens the same destinations; CSS decides when it shows, so jsdom tests its behaviour.

function json(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, statusText: '', headers: { get: () => 'application/json' }, json: async () => body };
}

async function renderAt(hash: string, role = 'ADMINISTRATOR', me: Record<string, unknown> = {}) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo) =>
      String(input) === '/api/auth/me' ? json(200, { id: 'u1', name: 'Asha Admin', email: 'asha@example.com', role, ...me }) : json(200, []),
    ),
  );
  window.location.hash = hash;
  document.body.innerHTML = '<div id="root"></div>';
  vi.resetModules();
  await act(async () => {
    await import('../src/main');
  });
  return screen.findByRole('navigation', { name: 'Main' });
}

afterEach(() => vi.restoreAllMocks());

describe('top navigation (VM-005-FR-006)', () => {
  it('puts the product mark, the sections, search and the profile control in one top bar, with no sidebar', async () => {
    const nav = await renderAt('/projects');
    const bar = nav.closest('header')!;
    expect(bar).toHaveClass('topnav');
    expect(within(bar).getByRole('link', { name: 'ICON' })).toBeInTheDocument();
    expect(within(bar).getByRole('searchbox')).toBeInTheDocument();
    expect(within(bar).getByRole('button', { name: 'Asha Admin, Administrator' })).toBeInTheDocument();
    expect(document.querySelector('.sidebar')).toBeNull();
  });

  it('lists Dashboard, Projects, Vendors and Staff in that order, marking the current section', async () => {
    const nav = await renderAt('/projects');
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual(['Dashboard', 'Projects', 'Vendors', 'Staff']);
    expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Vendors' })).not.toHaveAttribute('aria-current');
  });

  it('keeps every page reachable: imports and client advances stay under their sections (SC-004)', async () => {
    const nav = await renderAt('/vendor-imports');
    expect(within(nav).getByRole('link', { name: 'Vendors' })).toHaveAttribute('aria-current', 'page');
    await act(async () => {
      window.location.hash = '/client-advances';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('phone menu control (VM-005-FR-009)', () => {
  it('opens the same destinations, closes on Escape and returns focus to the control', async () => {
    const nav = await renderAt('/vendors', 'OFFICE_TEAM');
    const menu = screen.getByRole('button', { name: 'Menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveAttribute('aria-controls', nav.id);
    await userEvent.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');
    expect(nav).toHaveClass('is-open');
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual(['Dashboard', 'Projects', 'Vendors']);
    await userEvent.keyboard('{Escape}');
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveFocus();
  });

  it('closes when a destination is chosen', async () => {
    const nav = await renderAt('/vendors');
    const menu = screen.getByRole('button', { name: 'Menu' });
    await userEvent.click(menu);
    await userEvent.click(within(nav).getByRole('link', { name: 'Projects' }));
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(nav).not.toHaveClass('is-open');
  });
});

describe('profile control contents (VM-005-FR-007)', () => {
  it('shows only verified contact details', async () => {
    await renderAt('/vendors', 'OFFICE_TEAM', {
      email: 'asha@example.com',
      contacts: { email: 'asha@example.com', email_verified: false, phone: '+919876543210', phone_verified: true },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Asha Admin, Office Team' }));
    const panel = document.getElementById('profile-panel')!;
    expect(within(panel).getByText('+919876543210')).toBeInTheDocument();
    expect(within(panel).queryByText('asha@example.com')).toBeNull();
    expect(within(panel).getByRole('link', { name: 'Profile' })).toBeInTheDocument();
  });
});
