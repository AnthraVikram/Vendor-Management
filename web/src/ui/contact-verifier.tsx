import { FormEvent, useState } from 'react';
import { api } from '../api/client';
import { messageOf, waitOf } from '../pages/auth-card';
import type { Me } from './profile-menu';

// VM-001 FR-028 to FR-030 and section 15.1: add or change an email or mobile, or verify the stored one, by code. The
// contact becomes active only when the code is accepted; until then the existing verified contact stays.
export function ContactVerifier({
  kind,
  stored,
  onVerified,
}: {
  kind: 'EMAIL' | 'MOBILE';
  stored?: string | null;
  onVerified: (me: Me) => void;
}) {
  const label = kind === 'EMAIL' ? 'email address' : 'mobile number';
  const [value, setValue] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function send(useStored: boolean) {
    setError('');
    setNotice('');
    try {
      const body = useStored ? { kind } : { kind, value };
      const result = await api<{ message: string }>('/api/auth/contacts', { method: 'POST', body: JSON.stringify(body) });
      setSentTo(useStored ? stored ?? '' : value);
      setNotice(result.message);
    } catch (caught) {
      setError(messageOf(caught, 'No code was sent.'));
    }
  }

  async function resend() {
    setError('');
    try {
      await api('/api/auth/contacts/resend', { method: 'POST' });
      setNotice('A new code was sent.');
    } catch (caught) {
      const wait = waitOf(caught);
      setError(wait !== null ? `Wait ${wait} seconds before asking for another code.` : messageOf(caught, 'No new code was sent.'));
    }
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const me = await api<Me>('/api/auth/contacts/verify', { method: 'POST', body: JSON.stringify({ code }) });
      setSentTo('');
      setCode('');
      setValue('');
      setNotice(`Your ${label} is verified.`);
      onVerified(me);
    } catch (caught) {
      setError(messageOf(caught, 'The code was not accepted.'));
    }
  }

  return (
    <div className="contact-verifier">
      {notice ? <p className="notice" role="status">{notice}</p> : null}
      {!sentTo ? (
        <form
          className="inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            send(false);
          }}
        >
          {stored ? (
            <button type="button" onClick={() => send(true)}>
              Send a code to {stored}
            </button>
          ) : null}
          <label>
            {stored ? `Or a different ${label}` : `New ${label}`}
            <input value={value} inputMode={kind === 'EMAIL' ? 'email' : 'tel'} onChange={(event) => setValue(event.target.value)} />
          </label>
          <button type="submit" className="secondary" disabled={!value.trim()}>Send a code</button>
        </form>
      ) : (
        <form className="inline-form" onSubmit={verify}>
          <label>
            Code sent to {sentTo}
            <input value={code} inputMode="numeric" autoComplete="one-time-code" onChange={(event) => setCode(event.target.value)} />
          </label>
          <button type="submit">Verify</button>
          <button type="button" className="secondary" onClick={resend}>Send a new code</button>
        </form>
      )}
      {error ? <p className="error form-error" role="alert">{error}</p> : null}
    </div>
  );
}
