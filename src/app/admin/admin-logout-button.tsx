'use client';

import { useState } from 'react';

export function AdminLogoutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  return <div className="admin-logout-wrap"><button className="admin-logout" type="button" disabled={pending} onClick={async () => {
    if (pending) return;
    setPending(true); setError('');
    try {
      const response = await fetch('/api/admin/auth/logout', { method: 'POST', credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error('Sign-out request failed');
      window.location.replace('/admin/login');
    } catch { setError('Could not sign out. Please try again.'); setPending(false); }
  }}>{pending ? 'Signing out…' : 'Sign out'}</button>{error && <span className="admin-logout-error" role="alert">{error}</span>}</div>;
}
