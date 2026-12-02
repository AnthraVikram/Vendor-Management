import { FormEvent, useEffect, useState } from 'react';
import { StatusPill } from '../badges';
import { ApiError, api } from '../api/client';
import { formatDate } from '../time';
import { HistoryPanel } from './history-panel';
import { Avatar } from '../ui/avatar';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { Skeleton } from '../ui/skeleton';
import { LoadFailure } from '../ui/load-failure';

// VM-001 US-05: Administrator-only staff management. New staff join by invitation only (SET-21); names are changed
// only by their owners (SET-24); contacts are corrected by code to the new contact (DEC-24(b)).

type Mark = 'AWAITING_VERIFICATION' | 'REQUIRES_CONTACT_CORRECTION' | 'PASSWORD_CHANGE_REQUIRED';

interface Account {
  id: string;
  name: string;
  email: string | null;
  email_verified: boolean;
  phone: string | null;
  phone_verified: boolean;
  role: string;
  revoked: boolean;
  status: 'ACTIVE' | 'REVOKED';
  marks: Mark[];
  has_picture: boolean;
}

interface Invitation {
  id: string;
  contact_kind: 'EMAIL' | 'MOBILE';
  contact_value: string;
  role: string;
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REPLACED' | 'REVOKED';
  expires_at: string;
  invited_by: { id: string; name: string } | null;
}

interface StaffList {
  accounts: Account[];
  invitations: Invitation[];
  needs_attention: string[];
}

const ROLE_LABELS: Record<string, string> = { ADMINISTRATOR: 'Administrator', OFFICE_TEAM: 'Office Team', ACCOUNTANT: 'Accountant' };

// VM-005-FR-003: exactly the statuses and marks VM-001 defines, each with its own text.
const INVITATION_LABELS: Record<Invitation['status'], string> = {
  PENDING: 'Pending invitation',
  ACCEPTED: 'Accepted',
  EXPIRED: 'Expired invitation',
  REPLACED: 'Replaced',
  REVOKED: 'Revoked',
};
const MARK_LABELS: Record<Mark, string> = {
  AWAITING_VERIFICATION: 'Awaiting verification',
  REQUIRES_CONTACT_CORRECTION: 'Requires contact correction',
  PASSWORD_CHANGE_REQUIRED: 'Password change required',
};

type Update = (id: string, body: Record<string, unknown>, failure: string, success: string) => Promise<boolean>;
type Post = (path: string, body: Record<string, unknown> | null, failure: string, success: string) => Promise<boolean>;

function messageOf(caught: unknown, fallback: string): string {
  if (caught instanceof ApiError && caught.body.fields) return Object.values(caught.body.fields).join(' ');
  return caught instanceof Error ? caught.message : fallback;
}

export function StaffPage({ currentUserId }: { currentUserId: string }) {
  // null until the list arrives, so the page never shows "0 active" while loading (Feature 005 FR-039).
  const [list, setList] = useState<StaffList | null>(null);
  const [kind, setKind] = useState<'EMAIL' | 'MOBILE'>('EMAIL');
  const [contact, setContact] = useState('');
  const [role, setRole] = useState('OFFICE_TEAM');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revoking, setRevoking] = useState<Invitation | null>(null);

  function load() {
    api<StaffList>('/api/staff').then(setList).catch((caught: unknown) => {
      setError(caught instanceof ApiError ? caught.message : 'Could not load staff');
    });
  }

  useEffect(load, []);

  const post: Post = async (path, body, failure, success) => {
    setError('');
    setNotice('');
    try {
      await api(path, { method: 'POST', ...(body ? { body: JSON.stringify(body) } : {}) });
      setNotice(success);
      load();
      return true;
    } catch (caught) {
      setError(messageOf(caught, failure));
      return false;
    }
  };

  const update: Update = async (id, body, failure, success) => {
    setError('');
    setNotice('');
    try {
      await api(`/api/staff/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      setNotice(success);
      load();
      return true;
    } catch (caught) {
      setError(messageOf(caught, failure));
      return false;
    }
  };

  async function invite(event: FormEvent) {
    event.preventDefault();
    if (await post('/api/staff/invitations', { contact_kind: kind, contact, role }, 'Could not send the invitation', `Invitation sent to ${contact.trim()}.`)) setContact('');
  }

  const accounts = list?.accounts ?? [];
  const active = accounts.filter((person) => !person.revoked).length;
  const attention = accounts.filter((person) => list?.needs_attention.includes(person.id));
  return (
    <section className="grid staff-page">
      <header className="page-header">
        <div className="page-title">
          <h1>Staff</h1>
          <p className="page-subtitle">The server refuses this page's actions for anyone who is not an administrator.</p>
        </div>
      </header>

      {/* Outcomes of the actions below, announced to screen readers. */}
      <div aria-live="polite">{notice ? <p className="success-message" role="status">{notice}</p> : null}</div>
      {error && !list ? <LoadFailure message={error} onRetry={() => { setError(''); load(); }} /> : error ? <p className="error form-error" role="alert">{error}</p> : null}

      {!list && !error ? <Skeleton label="Loading staff" rows={3} /> : null}

      {/* Screenshot 122654: the people in one wide card, with a side column beside it (SET-26). */}
      <div className="staff-layout">
      <div className="staff-main">
      {list ? (
        <section className="card section" aria-labelledby="staff-accounts-heading">
          <div className="panel-heading">
            <h2 id="staff-accounts-heading">Accounts</h2>
            <p className="meta">{active} active · {accounts.length - active} revoked</p>
          </div>
          <div className="staff-list">
            {accounts.map((person) => (
              <StaffRow key={person.id} person={person} own={person.id === currentUserId} update={update} post={post} />
            ))}
          </div>
        </section>
      ) : null}
      </div>
      <div className="staff-side">
      <form className="card form-2col" onSubmit={invite} aria-label="Invite a staff member">
        <h2 className="span-2">Invite a staff member</h2>
        <label>
          Invite by
          <select value={kind} onChange={(event) => setKind(event.target.value as 'EMAIL' | 'MOBILE')}>
            <option value="EMAIL">Email address</option>
            <option value="MOBILE">Mobile number</option>
          </select>
        </label>
        <label>
          {kind === 'EMAIL' ? 'Email address' : 'Mobile number'}
          <input autoComplete="off" inputMode={kind === 'EMAIL' ? 'email' : 'tel'} value={contact} onChange={(event) => setContact(event.target.value)} />
        </label>
        <label>
          Role
          <select value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="ADMINISTRATOR">Administrator</option>
            <option value="OFFICE_TEAM">Office Team</option>
            <option value="ACCOUNTANT">Accountant</option>
          </select>
        </label>
        <p className="meta span-2">A code is sent to the contact. The invitee sets their own name and password; the invitation lasts 7 days.</p>
        <div className="form-actions">
          <button type="submit">Send invitation</button>
        </div>
      </form>

      {list && attention.length > 0 ? (
        <div className="card section" aria-label="Needs attention">
          <div className="section-heading">
            <div>
              <h2>Needs attention</h2>
              <span className="count-badge">{attention.length}</span>
            </div>
            <p>Active accounts awaiting contact verification or needing a contact correction.</p>
          </div>
          <ul className="plain-list">
            {attention.map((person) => (
              <li key={person.id}>
                {person.name}: {person.marks.filter((mark) => mark !== 'PASSWORD_CHANGE_REQUIRED').map((mark) => MARK_LABELS[mark]).join(', ')}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {list ? (
        <div className="card section">
          <div className="section-heading">
            <div>
              <h2>Invitations</h2>
              <span className="count-badge">{list.invitations.length}</span>
            </div>
          </div>
          {list.invitations.length === 0 ? <p className="muted">No invitations yet.</p> : null}
          <ul className="plain-list">
            {list.invitations.map((invitation) => (
              <li key={invitation.id} className="invitation-row">
                <strong>{invitation.contact_value}</strong> · {ROLE_LABELS[invitation.role] ?? invitation.role} ·{' '}
                <StatusPill status={invitation.status} label={INVITATION_LABELS[invitation.status]} />
                {invitation.status === 'PENDING' ? <span className="meta"> · expires {formatDate(invitation.expires_at)}</span> : null}
                {invitation.status === 'PENDING' || invitation.status === 'EXPIRED' ? (
                  <button
                    type="button"
                    className="secondary small"
                    onClick={() => post(`/api/staff/invitations/${invitation.id}/replace`, null, 'Could not issue a fresh invitation', `Fresh invitation sent to ${invitation.contact_value}.`)}
                  >
                    Issue fresh invitation
                  </button>
                ) : null}
                {invitation.status === 'PENDING' ? (
                  <button type="button" className="danger small" onClick={() => setRevoking(invitation)}>
                    Revoke invitation
                  </button>
                ) : null}
                {/* T046: invitation history, for Administrators only (the server enforces it). */}
                <HistoryPanel target="staff_invitation_id" id={invitation.id} label={`History of the invitation to ${invitation.contact_value}`} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      </div>
      </div>

      <ConfirmDialog
        open={revoking !== null}
        title="Revoke invitation?"
        message={revoking ? `The invitation to ${revoking.contact_value} stops working and its code can no longer be used. It stays listed as Revoked. Nothing else changes.` : ''}
        confirmLabel="Revoke invitation"
        danger
        onCancel={() => setRevoking(null)}
        onConfirm={() => {
          const target = revoking;
          setRevoking(null);
          if (target) post(`/api/staff/invitations/${target.id}/revoke`, null, 'Could not revoke the invitation', `Invitation to ${target.contact_value} revoked.`);
        }}
      />
    </section>
  );
}

function StaffRow({ person, own, update, post }: { person: Account; own: boolean; update: Update; post: Post }) {
  const [role, setRole] = useState(person.role);
  const [newPassword, setNewPassword] = useState('');
  const [restorePassword, setRestorePassword] = useState('');
  const [contactKind, setContactKind] = useState<'EMAIL' | 'MOBILE'>('EMAIL');
  const [contactValue, setContactValue] = useState('');
  const roleLabel = ROLE_LABELS[person.role] ?? person.role;

  async function saveRole(event: FormEvent) {
    event.preventDefault();
    await update(person.id, { role }, 'Could not change the role', `${person.name} is now ${ROLE_LABELS[role] ?? role}.`);
  }

  async function setPassword(event: FormEvent) {
    event.preventDefault();
    if (await update(person.id, { password: newPassword }, 'Could not set the password', `New password set for ${person.name}.`)) setNewPassword('');
  }

  async function restore(event: FormEvent) {
    event.preventDefault();
    const body = restorePassword ? { revoked: false, password: restorePassword } : { revoked: false };
    if (await update(person.id, body, 'Could not restore the account', `${person.name}'s account is restored.`)) setRestorePassword('');
  }

  async function correctContact(event: FormEvent) {
    event.preventDefault();
    const label = contactKind === 'EMAIL' ? 'email address' : 'mobile number';
    if (
      await post(
        `/api/staff/${person.id}/contacts`,
        { kind: contactKind, value: contactValue },
        'Could not correct the contact',
        `Code sent to the new ${label}. It becomes active when ${person.name} enters it.`,
      )
    ) {
      setContactValue('');
    }
  }

  const contacts = [
    person.email ? `${person.email}${person.email_verified ? '' : ' (not verified)'}` : null,
    person.phone ? `${person.phone}${person.phone_verified ? '' : ' (not verified)'}` : null,
  ].filter(Boolean);
  return (
    <article className={`staff-card${person.revoked ? ' is-revoked' : ''}`}>
      <div className="staff-head">
        <Avatar name={person.name} pictureUrl={person.has_picture ? `/api/auth/picture/${person.id}` : null} />
        <div className="staff-who">
          <h3>{person.name}{own ? <span className="you-tag"> (you)</span> : null}</h3>
          <p className="meta">{contacts.join(' · ') || 'No contact'}</p>
        </div>
        <div className="staff-badges">
          <span className="role-badge">Role: {roleLabel}</span>
          <StatusPill status={person.revoked ? 'REVOKED' : 'ACTIVE'} label={person.revoked ? 'Revoked' : 'Active'} />
          {person.marks.map((mark) => (
            <StatusPill key={mark} status={mark} label={MARK_LABELS[mark]} className="status-mark" />
          ))}
        </div>
        {!own ? (
          <form className="inline-form staff-role" onSubmit={saveRole}>
            <label>
              <span className="visually-hidden">Role</span>
              <select aria-label={`Role for ${person.name}`} value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="ADMINISTRATOR">Administrator</option>
                <option value="OFFICE_TEAM">Office Team</option>
                <option value="ACCOUNTANT">Accountant</option>
              </select>
            </label>
            <button type="submit" className="secondary">Save role</button>
          </form>
        ) : null}
      </div>
      <details className="staff-more">
      <summary>Manage {person.name}</summary>
      <div className="staff-manage">
        {!own && !person.revoked ? (
          <form className="inline-form" onSubmit={setPassword}>
            <label>
              New password
              <input
                type="password"
                autoComplete="new-password"
                aria-label={`New password for ${person.name}`}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </label>
            <button type="submit" className="secondary">Set password</button>
          </form>
        ) : null}
        {!own && !person.revoked ? (
          <form className="inline-form" onSubmit={correctContact}>
            <label>
              Correct contact
              <select aria-label={`Contact type for ${person.name}`} value={contactKind} onChange={(event) => setContactKind(event.target.value as 'EMAIL' | 'MOBILE')}>
                <option value="EMAIL">Email address</option>
                <option value="MOBILE">Mobile number</option>
              </select>
            </label>
            <label>
              New contact
              <input aria-label={`New contact for ${person.name}`} value={contactValue} onChange={(event) => setContactValue(event.target.value)} />
            </label>
            <button type="submit" className="secondary">Send code</button>
          </form>
        ) : null}
        {person.revoked ? (
          <form className="inline-form" onSubmit={restore}>
            <label>
              Password on restore (optional)
              <input
                type="password"
                autoComplete="new-password"
                aria-label={`Password on restore for ${person.name}`}
                value={restorePassword}
                onChange={(event) => setRestorePassword(event.target.value)}
              />
            </label>
            <button type="submit">Restore</button>
          </form>
        ) : null}
      </div>
      <HistoryPanel target="staff_user_id" id={person.id} label={`History of ${person.name}`} />
      {!person.revoked ? (
        <div className="staff-actions">
          <button
            type="button"
            className="danger small"
            onClick={() => update(person.id, { revoked: true }, 'Could not revoke the account', `${person.name}'s account is revoked.`)}
          >
            Revoke
          </button>
        </div>
      ) : null}
      </details>
    </article>
  );
}
