import { FormEvent, useRef, useState } from 'react';
import { api } from '../api/client';
import { Avatar } from '../ui/avatar';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { ChangePasswordForm } from '../ui/change-password';
import { ContactVerifier } from '../ui/contact-verifier';
import { ROLE_NAMES, type Me } from '../ui/profile-menu';
import { useUnsavedGuard } from '../ui/unsaved-guard';
import { messageOf } from './auth-card';

// VM-001 US-04 (T027): my name, verified contacts and picture. Only my own profile; my role is shown, not edited.
export function ProfilePage({ me, onChanged }: { me: Me; onChanged: (me: Me) => void }) {
  const [name, setName] = useState(me.name);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);
  // VM-005-FR-020: removing asks first and says what happens.
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  useUnsavedGuard(name !== me.name);

  async function saveName(event: FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      onChanged(await api<Me>('/api/auth/profile', { method: 'PATCH', body: JSON.stringify({ name }) }));
      setMessage('Name saved.');
    } catch (caught) {
      setError(messageOf(caught, 'The name was not saved.'));
    }
  }

  async function upload(event: FormEvent) {
    event.preventDefault();
    const chosen = file.current?.files?.[0];
    if (!chosen) return;
    setError('');
    setMessage('');
    const body = new FormData();
    body.append('file', chosen);
    try {
      onChanged(await api<Me>('/api/auth/picture', { method: 'PUT', body }));
      setMessage('Picture saved.');
      if (file.current) file.current.value = '';
    } catch (caught) {
      setError(messageOf(caught, 'The picture was not saved.'));
    }
  }

  async function removePicture() {
    setError('');
    try {
      await api('/api/auth/picture', { method: 'DELETE' });
      onChanged({ ...me, picture_url: null });
      setMessage('Picture removed.');
    } catch (caught) {
      setError(messageOf(caught, 'The picture was not removed.'));
    }
  }

  const contacts = me.contacts ?? { email: me.email, email_verified: true, phone: null, phone_verified: false };
  return (
    <section className="grid profile-page">
      <header className="page-header">
        <div className="page-title">
          <h1>Profile</h1>
          <p className="page-subtitle">Role: {ROLE_NAMES[me.role] ?? me.role}. Only an Administrator can change roles.</p>
        </div>
      </header>
      <div aria-live="polite">{message ? <p className="success-message" role="status">{message}</p> : null}</div>
      {error ? <p className="error form-error" role="alert">{error}</p> : null}

      {/* Approved board 3 (SET-26): name and picture on the left, contact details on the right. */}
      <div className="profile-columns">
      <div className="project-main">
      <form className="card grid" onSubmit={saveName} aria-label="Name">
        <h2>Name</h2>
        <label>Name<input value={name} autoComplete="name" onChange={(event) => setName(event.target.value)} /></label>
        <div className="form-actions"><button type="submit">Save name</button></div>
      </form>

      <div className="card grid">
        <h2>Picture</h2>
        <div className="picture-row">
        <Avatar name={me.name} pictureUrl={me.picture_url} size={56} />
        <form className="inline-form" onSubmit={upload}>
          <label>JPG or PNG, up to 2 MB<input ref={file} type="file" accept="image/jpeg,image/png" /></label>
          <button type="submit">Upload picture</button>
        </form>
        </div>
        {me.picture_url ? <button type="button" className="secondary" onClick={() => setConfirmRemove(true)}>Remove picture</button> : null}
        <ConfirmDialog
          open={confirmRemove}
          title="Remove your picture?"
          message="Your picture is removed and the default avatar shows in its place. You can upload a new picture at any time."
          confirmLabel="Remove picture"
          danger
          onCancel={() => setConfirmRemove(false)}
          onConfirm={() => {
            setConfirmRemove(false);
            removePicture();
          }}
        />
      </div>

      </div>
      <div className="project-main">
      <div className="card grid">
        <h2>Email address</h2>
        <p>{contacts.email ? `${contacts.email} (${contacts.email_verified ? 'verified' : 'not verified'})` : 'None'}</p>
        <ContactVerifier kind="EMAIL" stored={contacts.email_verified ? null : contacts.email} onVerified={onChanged} />
      </div>
      <div className="card grid">
        <h2>Mobile number</h2>
        <p>{contacts.phone ? `${contacts.phone} (${contacts.phone_verified ? 'verified' : 'not verified'})` : 'None'}</p>
        <ContactVerifier kind="MOBILE" stored={contacts.phone_verified ? null : contacts.phone} onVerified={onChanged} />
      </div>
      <p className="meta">A new email or number becomes active only after you enter the code sent to it. Your current verified contact stays until then.</p>
      <div className="card grid">
        <div className="panel-heading">
          <h2>Password</h2>
          <button type="button" className="secondary" aria-expanded={passwordOpen} aria-controls="profile-password" onClick={() => setPasswordOpen(!passwordOpen)}>Change password</button>
        </div>
        {passwordOpen ? <div id="profile-password"><ChangePasswordForm /></div> : null}
      </div>
      </div>
      </div>
    </section>
  );
}
