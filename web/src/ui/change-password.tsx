import { FormEvent, useState } from 'react';
import { api } from '../api/client';
import { useUnsavedGuard } from './unsaved-guard';

// Change password (VM-001), shared by the profile menu and the profile page (approved board 3). Same request and
// messages in both places; typed passwords count as unsaved changes.
export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  useUnsavedGuard(currentPassword !== '' || newPassword !== '');

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    try {
      await api('/api/auth/password', {
        method: 'POST',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Password changed.');
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Could not change the password');
    }
  }

  return (
    <form className="account-panel" onSubmit={changePassword}>
      <label>Current password<input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
      <label>New password<input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
      <button type="submit">Change password</button>
      {message ? <p role="status">{message}</p> : null}
    </form>
  );
}
