import { FormEvent, useState } from 'react';
import { api } from '../api/client';
import { ContactVerifier } from '../ui/contact-verifier';
import type { Me } from '../ui/profile-menu';
import { AuthCard, messageOf } from './auth-card';

// VM-001 gates. The server refuses every other page while they apply (research R-07); these screens explain why and
// let the person resolve it.

// Section 15.1 (AUD-15.2, AUD-15.7): an existing account verifies a contact once, at its first sign-in after the upgrade.
export function VerifyContactGate({ me, onResolved, onSignOut }: { me: Me; onResolved: (me: Me) => void; onSignOut: () => void }) {
  return (
    <AuthCard
      title="Verify your contact details"
      intro="To keep your account secure and let you recover it, verify your email address or mobile number once. We will send a code to it. Your account, role and records stay exactly as they are."
      foot={
        <p>
          Cannot reach this email or number? Ask an Administrator to correct it. · <button type="button" className="link-button" onClick={onSignOut}>Sign out</button>
        </p>
      }
    >
      {me.contact_review_required ? (
        <p className="notice" role="status">An Administrator needs to check the contact details on your account. You can still verify a contact that only you use.</p>
      ) : null}
      <h2>Email address</h2>
      <ContactVerifier kind="EMAIL" stored={me.contacts?.email_verified ? null : me.contacts?.email ?? me.email} onVerified={onResolved} />
      <h2>Mobile number</h2>
      <ContactVerifier kind="MOBILE" stored={me.contacts?.phone_verified ? null : me.contacts?.phone} onVerified={onResolved} />
    </AuthCard>
  );
}

// VM-001-FR-072: after an emergency reset, the temporary password must be changed before anything else.
export function ForcedPasswordChange({ onChanged, onSignOut }: { onChanged: () => void; onSignOut: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api('/api/auth/password', { method: 'POST', body: JSON.stringify({ current_password: current, new_password: next }) });
      onChanged();
    } catch (caught) {
      setError(messageOf(caught, 'The password was not changed.'));
    }
  }

  return (
    <AuthCard
      title="Choose a new password"
      intro="Your password was reset by the emergency recovery procedure. Enter the temporary password you were given, then choose your own."
      foot={<button type="button" className="link-button" onClick={onSignOut}>Sign out</button>}
    >
      <form className="grid auth-form" onSubmit={submit}>
        <label>Temporary password<input type="password" value={current} autoComplete="current-password" onChange={(event) => setCurrent(event.target.value)} /></label>
        <label>New password<input type="password" value={next} autoComplete="new-password" onChange={(event) => setNext(event.target.value)} /></label>
        {error ? <p className="error form-error" role="alert">{error}</p> : null}
        <button type="submit">Change password</button>
      </form>
    </AuthCard>
  );
}
