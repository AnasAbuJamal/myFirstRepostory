'use client';

import {useEffect, useState} from 'react';

const signal = 'lumenvale.teacher.signed-out';
function returnToLogin() {
  window.location.replace('/login');
}

export default function SessionControls() {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setReady(true);
    function changed(event: StorageEvent) {
      if (event.key === signal) returnToLogin();
    }
    function restored(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener('storage', changed);
    window.addEventListener('pageshow', restored);
    return () => {
      window.removeEventListener('storage', changed);
      window.removeEventListener('pageshow', restored);
    };
  }, []);

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/sign-out', {
        method: 'POST', credentials: 'same-origin', redirect: 'error',
        headers: {'Content-Type': 'application/json'}, body: '{}'
      });
      if (!response.ok || (response.status !== 204 && !(await response.json()).success)) {
        throw new Error('Sign-out failed');
      }
      const session = await fetch('/api/auth/get-session', {
        credentials: 'same-origin', cache: 'no-store', redirect: 'error'
      });
      if (!session.ok || (await session.json()) !== null) throw new Error('Session still active');
    } catch {
      setError('Could not confirm sign-out. Try again before leaving this device.');
      setBusy(false);
      return;
    }
    // Only signal a completed logout. No account data is stored in the browser.
    try { localStorage.setItem(signal, String(Date.now())); } catch { /* storage may be disabled */ }
    returnToLogin();
  }

  return <div style={{display:'flex',alignItems:'center',justifyContent:'flex-end',gap:12,flexWrap:'wrap'}}>
    {error && <span role="alert" className="error">{error}</span>}
    <button className="button secondary" type="button" disabled={!ready || busy} onClick={signOut}>
      {busy ? 'Signing out…' : 'Sign out'}
    </button>
  </div>;
}
