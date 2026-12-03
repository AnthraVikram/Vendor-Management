import { KeyboardEvent, useRef, useState } from 'react';
import { api } from '../api/client';
import { formatDate } from '../time';
import { Avatar } from './avatar';
import { ConfirmDialog } from './confirm-dialog';
import { Tooltip } from './tooltip';
import { ChangePasswordForm } from './change-password';
import { canLeave } from './unsaved-guard';

// Feature 005 US5: the top-right profile icon and its menu (FR-030 to FR-032). Switching user signs the person out
// exactly as Sign out does; nothing about either person is stored in the browser.

// VM-001: email may be absent (a mobile-only account); `mode` is the server's gate (verification or forced change).
export interface Me {
  id: string;
  name: string;
  email: string | null;
  role: string;
  created_at?: string;
  mode?: 'ACTIVE' | 'VERIFICATION_REQUIRED' | 'PASSWORD_CHANGE_REQUIRED';
  contacts?: { email: string | null; email_verified: boolean; phone: string | null; phone_verified: boolean };
  contact_review_required?: boolean;
  picture_url?: string | null;
}

export const ROLE_NAMES: Record<string, string> = { ADMINISTRATOR: 'Administrator', OFFICE_TEAM: 'Office Team', ACCOUNTANT: 'Accountant' };

// First letters of the first two words of the name (FR-030).
export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('');
}

export function ProfileMenu({ me, onSignedOut }: { me: Me; onSignedOut: (switchedFrom?: string) => void }) {
  const [open, setOpen] = useState(false);
  const [confirmSwitch, setConfirmSwitch] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const roleName = ROLE_NAMES[me.role] ?? me.role;
  const label = `${me.name}, ${roleName}`;

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open || confirmSwitch) return;
    setOpen(false);
    button.current?.focus();
  }

  async function signOut(switching: boolean) {
    await api('/api/auth/logout', { method: 'POST' });
    onSignedOut(switching ? me.name : undefined);
  }

  return (
    <div className={`profile-menu${open ? ' is-open' : ''}`} onKeyDown={closeOnEscape}>
      <Tooltip label={label}>
        <button
          type="button"
          ref={button}
          className="profile-button"
          aria-label={label}
          aria-expanded={open}
          aria-controls="profile-panel"
          onClick={() => setOpen(!open)}
        >
          {/* The first name beside the picture or default avatar, as in the screenshots (VM-005-FR-007; VM-001-FR-032). */}
          <span className="profile-name" aria-hidden="true">{me.name.trim().split(/\s+/)[0]}</span>
          <Avatar name={me.name} pictureUrl={me.picture_url} size={28} />
        </button>
      </Tooltip>
      {open ? (
        <div id="profile-panel" className="profile-panel">
          <div className="account-who">
            <strong>{me.name}</strong>
            <span>{roleName}</span>
            {/* VM-005-FR-007: verified contact details only; an account without contact data shows its sign-in email. */}
            {me.contacts ? (me.contacts.email_verified && me.contacts.email ? <span>{me.contacts.email}</span> : null) : me.email ? <span>{me.email}</span> : null}
            {me.contacts?.phone_verified && me.contacts.phone ? <span>{me.contacts.phone}</span> : null}
            {me.created_at ? <span>Account created {formatDate(me.created_at)}</span> : null}
          </div>
          <ChangePasswordForm />
          <a href="#/profile" className="button secondary small" onClick={() => setOpen(false)}>Profile</a>
          <div className="account-actions">
            <button type="button" className="secondary" onClick={() => canLeave() && setConfirmSwitch(true)}>Switch user</button>
            <button type="button" className="secondary" onClick={() => canLeave() && signOut(false)}>Sign out</button>
          </div>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirmSwitch}
        title="Switch user?"
        message={`${me.name} will be signed out, exactly as with Sign out: the current session ends and the sign-in screen opens. The next person signs in with their own email or mobile number and password.`}
        confirmLabel="Switch user"
        onCancel={() => setConfirmSwitch(false)}
        onConfirm={() => {
          setConfirmSwitch(false);
          signOut(true);
        }}
      />
    </div>
  );
}
