'use client';

import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { Mark } from '@/components/badlands/Bits';
import Klefi from '@/components/admin/Klefi';
import { Button, Field, Notice } from '@/components/admin/ui';
import { SERVER_IP } from '@/components/badlands/data';
import { safeNext } from '@/lib/safe-next';

function LoginForm() {
  const next = safeNext(useSearchParams().get('next'));
  const inputRef = useRef<HTMLInputElement>(null);
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { inputRef.current?.focus(); }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await fetch('/api/admin/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
      if (res.ok) { window.location.href = next; return; }
      const data = await res.json().catch(() => ({})) as { error?: string };
      setError(`✗ ${data.error ?? 'Aðgangslykillinn er ekki réttur.'}`);
      setToken('');
      inputRef.current?.focus();
    } catch {
      setError('✗ Nettenging brást. Reyndu aftur.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Klefi id="velar">
      <form className="a-skilti a-fjol" onSubmit={submit}>
        <div className="a-skilti__haus">
          <Mark />
          <div>
            <h1>Stjórnborð</h1>
            <p className="a-muted">{SERVER_IP}</p>
          </div>
        </div>
        <div className="a-stack">
          <Field label="Aðgangslykill">
            <input ref={inputRef} className="a-input" type="password" value={token} onChange={e => setToken(e.target.value)} autoComplete="current-password" />
          </Field>
          <Notice text={error} />
          <Button type="submit" disabled={loading || !token}>{loading ? 'Staðfesti' : 'Skrá inn'}</Button>
        </div>
      </form>
    </Klefi>
  );
}

export default function AdminLoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
