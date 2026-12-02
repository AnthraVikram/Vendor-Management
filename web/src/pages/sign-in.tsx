import { FormEvent, useState } from 'react';
import { api } from '../api/client';
import { AuthCard } from './auth-card';

// `notice` says who Switch user just signed out (Feature 005 FR-032); it is held in memory, never stored.
// VM-001-FR-011: a verified email address or mobile number, with the password. The field keeps the name `email` (U5).
export function SignIn({ onSignedIn, notice }: { onSignedIn: () => void; notice?: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      onSignedIn();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Sign-in failed');
    }
  }

  return (
    <AuthCard
      title="Sign in"
      intro="Use your staff account to continue."
      foot={
        <>
          <p><a href="#/forgot-password">Forgot your password?</a> · <a href="#/accept-invitation">Accept an invitation</a></p>
          <p>Access is for active staff. An administrator manages staff accounts.</p>
        </>
      }
    >
      {notice ? <p className="notice" role="status">{notice}</p> : null}
      <form className="grid auth-form" onSubmit={submit}>
        <label>
          Email or mobile number
          <input value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
        </label>
        {error ? <p className="error form-error" role="alert">{error}</p> : null}
        <button type="submit">Sign in</button>
      </form>
    </AuthCard>
  );
}
