'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export function AdminLoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setPending(true); setError('');
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const response = await fetch('/api/admin/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', cache: 'no-store',
        body: JSON.stringify({ email: String(data.get('email') || ''), password: String(data.get('password') || '') }),
      });
      if (!response.ok) { setError('Unable to sign in. Check your details and try again.'); return; }
      form.reset();
      router.replace('/admin');
      router.refresh();
    } catch { setError('Unable to sign in. Please try again.'); }
    finally { setPending(false); }
  };
  return <form className="admin-login-form" onSubmit={submit}><label htmlFor="admin-email">Email address</label><input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={254}/><label htmlFor="admin-password">Password</label><input id="admin-password" name="password" type="password" autoComplete="current-password" required/>{error && <p className="admin-form-error" role="alert">{error}</p>}<button className="admin-submit" type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in securely'}</button></form>;
}
