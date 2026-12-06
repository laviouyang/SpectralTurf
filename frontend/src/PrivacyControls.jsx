/*
 * PrivacyControls.jsx - Version 2.0 Part C (2026-12-06): "Download My Data" and "Delete My
 * Account", shown in the account menu when logged in.
 *
 *  - Download My Data: saves one JSON file with everything stored about your account
 *    (username, when it was made, your saved fields and analyses). GET /api/account/export
 *  - Delete My Account: you must type your password again and tick a box. It permanently
 *    removes the account, saved fields and analyses, and logs you out everywhere.
 *    POST /api/account/delete
 */
import { useState } from 'react';
import { deleteAccount, downloadMyData } from './api.js';
import { Link } from './router.jsx';

export default function PrivacyControls({ user, onDeleted }) {
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState('');
  const [sure, setSure] = useState(false);

  async function download() {
    setBusy('download');
    setError('');
    setMessage('');
    try {
      const count = await downloadMyData();
      setMessage(`Downloaded: ${count} saved field${count === 1 ? '' : 's'} / analyses and your account details.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  async function reallyDelete(event) {
    event.preventDefault();
    setBusy('delete');
    setError('');
    setMessage('');
    try {
      await deleteAccount(password);
      onDeleted();
    } catch (e) {
      setError(e.message);
      setBusy('');
    }
  }

  function cancel() {
    setConfirming(false);
    setPassword('');
    setSure(false);
    setError('');
  }

  return (
    <section className="privacy-controls" aria-label="Safety and privacy">
      <h3>Safety &amp; Privacy</h3>
      <p className="muted">
        Your data is yours. <Link to="/about#privacy">What is stored and what is not</Link>
      </p>
      {!confirming && (
        <div className="button-row">
          <button type="button" className="secondary" onClick={download} disabled={busy !== ''}>
            {busy === 'download' ? 'Preparing…' : 'Download My Data'}
          </button>
          <button type="button" className="link-button danger-link" onClick={() => { setConfirming(true); setMessage(''); setError(''); }}>
            Delete My Account
          </button>
        </div>
      )}
      {message && <p className="ok">{message}</p>}

      {confirming && (
        <form className="delete-confirm" onSubmit={reallyDelete}>
          <p>
            <strong>Delete the account &ldquo;{user.username}&rdquo;? This can&apos;t be undone.</strong>
          </p>
          <p>
            Your account, all your saved fields and saved analyses are permanently deleted, and you
            are logged out on every device. There is no backup to restore from. If you want a copy,
            cancel and use Download My Data first.
          </p>
          <label>
            Type your password to confirm
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <label className="check-row">
            <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
            I understand this can&apos;t be undone.
          </label>
          <div className="button-row">
            <button type="submit" className="danger" disabled={busy !== '' || !password || !sure}>
              {busy === 'delete' ? 'Deleting…' : 'Delete Forever'}
            </button>
            <button type="button" className="secondary" onClick={cancel} disabled={busy !== ''}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && <p className="problems-box">{error}</p>}
    </section>
  );
}
