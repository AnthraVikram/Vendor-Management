import { FormEvent, useState } from 'react';
import { api } from '../api/client';
import { AuthCard, messageOf, waitOf } from './auth-card';

// VM-001 US-01 (T015; analysis U2): the invitee enters the email or mobile number the invitation was sent to and the
// code, then their name and a password. No token is stored anywhere.
export function AcceptInvitation({ onDone }: { onDone: () => void }) {
  const [contact, setContact] = useState('');
  const [code, setCode] = useState('');
  const [completion, setCompletion] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [done, setDone] = useState(false);

  async function verify(event: FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      const result = await api<{ completion: string }>('/api/auth/invitations/verify', { method: 'POST', body: JSON.stringify({ contact, code }) });
      setCompletion(result.completion);
    } catch (caught) {
      setError(messageOf(caught, 'The code was not accepted.'));
    }
  }

  async function resend() {
    setError('');
    setNotice('');
    try {
      const result = await api<{ message: string }>('/api/auth/invitations/resend', { method: 'POST', body: JSON.stringify({ contact }) });
      setNotice(result.message);
    } catch (caught) {
      const wait = waitOf(caught);
      setError(wait !== null ? `Wait ${wait} seconds before asking for another code.` : messageOf(caught, 'No new code was sent.'));
    }
  }

  async function complete(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api('/api/auth/invitations/complete', { method: 'POST', body: JSON.stringify({ completion, name, password }) });
      setDone(true);
    } catch (caught) {
      setError(messageOf(caught, 'The account could not be set up.'));
    }
  }

  if (done) {
    return (
      <AuthCard title="Your account is ready" intro="Sign in with your email or mobile number and the password you chose.">
        <button type="button" onClick={onDone}>Go to sign in</button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Accept your invitation" intro="Enter the email address or mobile number your invitation was sent to, and the code in it." foot={<p><a href="#/">Back to sign in</a></p>}>
      {notice ? <p className="notice" role="status">{notice}</p> : null}
      {!completion ? (
        <form className="grid auth-form" onSubmit={verify}>
          <label>Email or mobile number<input value={contact} onChange={(event) => setContact(event.target.value)} autoComplete="username" /></label>
          <label>Code<input value={code} inputMode="numeric" autoComplete="one-time-code" onChange={(event) => setCode(event.target.value)} /></label>
          {error ? <p className="error form-error" role="alert">{error}</p> : null}
          <button type="submit">Check code</button>
          <button type="button" className="secondary" disabled={!contact.trim()} onClick={resend}>Send a new code</button>
        </form>
      ) : (
        <form className="grid auth-form" onSubmit={complete}>
          <p className="success-message" role="status">Code accepted. Choose your name and password.</p>
          <label>Your name<input value={name} autoComplete="name" onChange={(event) => setName(event.target.value)} /></label>
          <label>Password<input type="password" value={password} autoComplete="new-password" onChange={(event) => setPassword(event.target.value)} /></label>
          {error ? <p className="error form-error" role="alert">{error}</p> : null}
          <button type="submit">Set up my account</button>
        </form>
      )}
    </AuthCard>
  );
}
