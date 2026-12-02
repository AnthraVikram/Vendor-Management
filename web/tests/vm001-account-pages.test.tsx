import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AcceptInvitation } from '../src/pages/accept-invitation';
import { ForcedPasswordChange, VerifyContactGate } from '../src/pages/account-gates';
import { ForgotPassword } from '../src/pages/forgot-password';
import { ProfilePage } from '../src/pages/profile';
import { SignIn } from '../src/pages/sign-in';
import type { Me } from '../src/ui/profile-menu';

// VM-001 screens: T015 (accept an invitation), T020 (sign-in links, verification gate), T023 (recovery, forced change),
// T027 (profile). Each request is answered by a route table; calls are recorded for assertions.
type Reply = { status: number; body: unknown };
type Route = (init: RequestInit | undefined) => Reply;

function respond(routes: Record<string, Route | Reply>) {
  const calls: { url: string; method: string; body: unknown }[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const raw = init?.body;
    calls.push({ url, method, body: typeof raw === 'string' ? JSON.parse(raw) : raw ?? null });
    const entry = routes[`${method} ${url}`];
    const reply = typeof entry === 'function' ? entry(init) : entry ?? { status: 404, body: { message: 'Not found.' } };
    return { ok: reply.status < 300, status: reply.status, headers: { get: () => 'application/json' }, json: async () => reply.body };
  });
  vi.stubGlobal('fetch', fetchMock);
  return calls;
}

const me: Me = {
  id: 'u1',
  name: 'Omar Office',
  email: 'omar@example.com',
  role: 'OFFICE_TEAM',
  mode: 'ACTIVE',
  contacts: { email: 'omar@example.com', email_verified: true, phone: null, phone_verified: false },
  picture_url: null,
};

describe('sign-in (T020)', () => {
  it('asks for an email or mobile number, and links to recovery and invitation acceptance', () => {
    render(<SignIn onSignedIn={vi.fn()} />);
    expect(screen.getByLabelText('Email or mobile number')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute('href', '#/forgot-password');
    expect(screen.getByRole('link', { name: 'Accept an invitation' })).toHaveAttribute('href', '#/accept-invitation');
  });
});

describe('accepting an invitation (T015)', () => {
  it('checks the contact and code, then sets the name and password', async () => {
    const calls = respond({
      'POST /api/auth/invitations/verify': { status: 200, body: { completion: 'signed-token' } },
      'POST /api/auth/invitations/complete': { status: 201, body: { id: 'u9' } },
    });
    const onDone = vi.fn();
    render(<AcceptInvitation onDone={onDone} />);
    await userEvent.type(screen.getByLabelText('Email or mobile number'), 'nina@example.com');
    await userEvent.type(screen.getByLabelText('Code'), '123456');
    await userEvent.click(screen.getByRole('button', { name: 'Check code' }));
    await userEvent.type(await screen.findByLabelText('Your name'), 'Nina New');
    await userEvent.type(screen.getByLabelText('Password'), 'a-good-password');
    await userEvent.click(screen.getByRole('button', { name: 'Set up my account' }));
    expect(await screen.findByRole('heading', { name: 'Your account is ready' })).toBeInTheDocument();
    expect(calls.map((call) => [call.url, call.body])).toEqual([
      ['/api/auth/invitations/verify', { contact: 'nina@example.com', code: '123456' }],
      ['/api/auth/invitations/complete', { completion: 'signed-token', name: 'Nina New', password: 'a-good-password' }],
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'Go to sign in' }));
    expect(onDone).toHaveBeenCalled();
  });

  it('shows the wait before a new code can be sent, and the server\'s refusal of a code', async () => {
    respond({
      'POST /api/auth/invitations/resend': { status: 429, body: { code: 'RESEND_COOLDOWN', message: 'Wait 95 seconds before asking for another code.', wait_seconds: 95 } },
      'POST /api/auth/invitations/verify': { status: 400, body: { code: 'CODE_NOT_ACCEPTED', message: 'That code is not valid.' } },
    });
    render(<AcceptInvitation onDone={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Email or mobile number'), 'nina@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send a new code' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Wait 95 seconds before asking for another code.');
    await userEvent.type(screen.getByLabelText('Code'), '000000');
    await userEvent.click(screen.getByRole('button', { name: 'Check code' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That code is not valid.');
  });
});

describe('recovering a password (T023)', () => {
  it('sends a code, checks it and sets a new password, saying every session ended', async () => {
    const calls = respond({
      'POST /api/auth/recovery': { status: 202, body: { message: 'If the details match a staff account, a code has been sent.' } },
      'POST /api/auth/recovery/verify': { status: 200, body: { completion: 'recovery-token' } },
      'POST /api/auth/recovery/complete': { status: 200, body: { status: 'password-reset' } },
    });
    render(<ForgotPassword onDone={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Email or mobile number'), '98765 43210');
    await userEvent.click(screen.getByRole('button', { name: 'Send a code' }));
    expect(await screen.findByRole('status')).toHaveTextContent('If the details match a staff account');
    await userEvent.type(screen.getByLabelText('Code'), '654321');
    await userEvent.click(screen.getByRole('button', { name: 'Check code' }));
    await userEvent.type(await screen.findByLabelText('New password'), 'a-new-password');
    await userEvent.click(screen.getByRole('button', { name: 'Set new password' }));
    expect(await screen.findByText(/Every session on your account has ended/)).toBeInTheDocument();
    expect(calls.map((call) => call.body)).toEqual([
      { identifier: '98765 43210' },
      { identifier: '98765 43210', code: '654321' },
      { completion: 'recovery-token', new_password: 'a-new-password' },
    ]);
  });
});

describe('account gates (T020, T023)', () => {
  it('explains why an existing account must verify a contact, and sends the code to the stored email', async () => {
    const verified = { ...me, mode: 'ACTIVE' as const };
    const calls = respond({
      'POST /api/auth/contacts': { status: 202, body: { status: 'CODE_SENT', message: 'A code was sent to omar@example.com.' } },
      'POST /api/auth/contacts/verify': { status: 200, body: verified },
    });
    const onResolved = vi.fn();
    const waiting: Me = { ...me, mode: 'VERIFICATION_REQUIRED', contacts: { email: 'omar@example.com', email_verified: false, phone: null, phone_verified: false } };
    render(<VerifyContactGate me={waiting} onResolved={onResolved} onSignOut={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Verify your contact details' })).toBeInTheDocument();
    expect(screen.getByText(/Your account, role and records stay exactly as they are/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Send a code to omar@example.com' }));
    await userEvent.type(await screen.findByLabelText('Code sent to omar@example.com'), '111222');
    await userEvent.click(screen.getByRole('button', { name: 'Verify' }));
    expect(onResolved).toHaveBeenCalledWith(verified);
    expect(calls.map((call) => call.body)).toEqual([{ kind: 'EMAIL' }, { code: '111222' }]);
  });

  it('asks for the temporary password and a new one after an emergency reset (FR-072)', async () => {
    const calls = respond({ 'POST /api/auth/password': { status: 200, body: { status: 'password-changed' } } });
    const onChanged = vi.fn();
    render(<ForcedPasswordChange onChanged={onChanged} onSignOut={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Temporary password'), 'temp-123');
    await userEvent.type(screen.getByLabelText('New password'), 'my-own-password');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(onChanged).toHaveBeenCalled();
    expect(calls[0].body).toEqual({ current_password: 'temp-123', new_password: 'my-own-password' });
  });
});

describe('my profile (T027)', () => {
  it('saves my name, shows my role read-only, and adds a mobile number by code', async () => {
    const withPhone: Me = { ...me, contacts: { ...me.contacts!, phone: '+919876543210', phone_verified: true } };
    const calls = respond({
      'PATCH /api/auth/profile': { status: 200, body: { ...me, name: 'Omar O.' } },
      'POST /api/auth/contacts': { status: 202, body: { message: 'A code was sent to +919876543210.' } },
      'POST /api/auth/contacts/verify': { status: 200, body: withPhone },
    });
    const onChanged = vi.fn();
    render(<ProfilePage me={me} onChanged={onChanged} />);
    expect(screen.getByText(/Role: Office Team/)).toBeInTheDocument();
    const name = screen.getByRole('form', { name: 'Name' });
    await userEvent.clear(within(name).getByLabelText('Name'));
    await userEvent.type(within(name).getByLabelText('Name'), 'Omar O.');
    await userEvent.click(within(name).getByRole('button', { name: 'Save name' }));
    expect(onChanged).toHaveBeenCalledWith(expect.objectContaining({ name: 'Omar O.' }));

    await userEvent.type(screen.getByLabelText('New mobile number'), '98765 43210');
    const sendButtons = screen.getAllByRole('button', { name: 'Send a code' });
    await userEvent.click(sendButtons[sendButtons.length - 1]);
    await userEvent.type(await screen.findByLabelText('Code sent to 98765 43210'), '333444');
    await userEvent.click(screen.getByRole('button', { name: 'Verify' }));
    expect(onChanged).toHaveBeenLastCalledWith(withPhone);
    expect(calls.map((call) => [call.method, call.url])).toEqual([
      ['PATCH', '/api/auth/profile'],
      ['POST', '/api/auth/contacts'],
      ['POST', '/api/auth/contacts/verify'],
    ]);
  });

  // VM-005 approved board 3 (SET-26): the profile page keeps a Change password control, using the same request as the menu.
  it('changes the password from the Password card on the profile page', async () => {
    const calls = respond({ 'POST /api/auth/password': { status: 200, body: { status: 'CHANGED' } } });
    render(<ProfilePage me={me} onChanged={vi.fn()} />);
    expect(screen.queryByLabelText('Current password')).toBeNull();
    const open = screen.getByRole('button', { name: 'Change password' });
    await userEvent.click(open);
    expect(open).toHaveAttribute('aria-expanded', 'true');
    await userEvent.type(screen.getByLabelText('Current password'), 'old-password-1');
    await userEvent.type(screen.getByLabelText('New password'), 'new-password-22');
    const form = screen.getByLabelText('Current password').closest('form')!;
    await userEvent.click(within(form).getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText('Password changed.')).toBeInTheDocument();
    expect(calls).toEqual([{ url: '/api/auth/password', method: 'POST', body: { current_password: 'old-password-1', new_password: 'new-password-22' } }]);
  });

  it('shows the default avatar without a picture, uploads one, and removes it', async () => {
    const withPicture: Me = { ...me, picture_url: '/api/auth/picture/u1' };
    const calls = respond({ 'PUT /api/auth/picture': { status: 200, body: withPicture }, 'DELETE /api/auth/picture': { status: 204, body: null } });
    const onChanged = vi.fn();
    const { rerender } = render(<ProfilePage me={me} onChanged={onChanged} />);
    expect(screen.getByTestId('avatar-default')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove picture' })).toBeNull();
    const picture = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'me.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText('JPG or PNG, up to 2 MB'), picture);
    await userEvent.click(screen.getByRole('button', { name: 'Upload picture' }));
    expect(onChanged).toHaveBeenCalledWith(withPicture);
    expect(calls[0].method).toBe('PUT');
    expect(calls[0].body).toBeInstanceOf(FormData);

    rerender(<ProfilePage me={withPicture} onChanged={onChanged} />);
    expect(screen.getByTestId('avatar-picture')).toHaveAttribute('src', '/api/auth/picture/u1');
    await userEvent.click(screen.getByRole('button', { name: 'Remove picture' }));
    // VM-005-FR-020 (T016): removing asks first.
    const dialog = screen.getByRole('dialog', { name: 'Remove your picture?' });
    expect(dialog).toHaveTextContent('default avatar');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove picture' }));
    expect(onChanged).toHaveBeenLastCalledWith(expect.objectContaining({ picture_url: null }));
  });
});
