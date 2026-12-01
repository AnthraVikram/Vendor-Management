import { FormEvent, useState } from 'react';
import { api } from '../api/client';
import { AuthCard, messageOf } from './auth-card';

// VM-001 US-03 (T023): recovery by a verified email or mobile number and a code. Every answer is the same whether or
// not the details match an account (FR-010).
export function ForgotPassword({ onDone }: { onDone: () => void }) {
  const [identifier, setIdentifier] = useState('');
  const [requested, setRequested] = useState(false);
  const [code, setCode] = useState('');
  const [completion, setCompletion] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [done, setDone] = useState(false);

  async function request(event?: FormEvent, resend = false) {
    event?.preventDefault();
    setError('');
    try {
      const result = await api<{ message: string }>(resend ? '/api/auth/recovery/resend' : '/api/auth/recovery', { method: 'POST', body: JSON.stringify({ identifier }) });
      setNotice(result.message);
      setRequested(true);
    } catch (caught) {
      setError(messageOf(caught, 'Try again later.'));
    }
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const result = await api<{ completion: string }>('/api/auth/recovery/verify', { method: 'POST', body: JSON.stringify({ identifier, code }) });
      setCompletion(result.completion);
    } catch (caught) {
      setError(messageOf(caught, 'The code was not accepted.'));
    }
  }

  async function complete(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api('/api/auth/recovery/complete', { method: 'POST', body: JSON.stringify({ completion, new_password: password }) });
      setDone(true);
    } catch (caught) {
      setError(messageOf(caught, 'The password was not changed.'));
    }
  }

  if (done) {
    return (
      <AuthCard title="Password changed" intro="Every session on your account has ended. Sign in with your new password.">
        <button type="button" onClick={onDone}>Go to sign in</button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Forgot your password?" intro="Enter your verified email address or mobile number. We will send you a code." foot={<p><a href="#/">Back to sign in</a></p>}>
      {notice ? <p className="notice" role="status">{notice}</p> : null}
      {!requested ? (
        <form className="grid auth-form" onSubmit={(event) => request(event)}>
          <label>Email or mobile number<input value={identifier} autoComplete="username" onChange={(event) => setIdentifier(event.target.value)} /></label>
          {error ? <p className="error form-error" role="alert">{error}</p> : null}
          <button type="submit">Send a code</button>
        </form>
      ) : !completion ? (
        <form className="grid auth-form" onSubmit={verify}>
          <label>Code<input value={code} inputMode="numeric" autoComplete="one-time-code" onChange={(event) => setCode(event.target.value)} /></label>
          {error ? <p className="error form-error" role="alert">{error}</p> : null}
          <button type="submit">Check code</button>
          <button type="button" className="secondary" onClick={() => request(undefined, true)}>Send a new code</button>
        </form>
      ) : (
        <form className="grid auth-form" onSubmit={complete}>
          <label>New password<input type="password" value={password} autoComplete="new-password" onChange={(event) => setPassword(event.target.value)} /></label>
          {error ? <p className="error form-error" role="alert">{error}</p> : null}
          <button type="submit">Set new password</button>
        </form>
      )}
    </AuthCard>
  );
}
