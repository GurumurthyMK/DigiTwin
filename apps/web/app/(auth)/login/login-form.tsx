'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/lib/auth-store';

export function LoginForm() {
  const router = useRouter();
  const { login, loginDemo, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  // Internal testing entry only: hidden unless NEXT_PUBLIC_ENABLE_DEMO
  // is explicitly set to 'true'. The final product shows no demo entry.
  const demoEnabled = process.env.NEXT_PUBLIC_ENABLE_DEMO === 'true';
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setFieldError('Enter your email and password.');
      return;
    }
    setFieldError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace('/home');
    } catch {
      /* error surfaces from the store */
    } finally {
      setBusy(false);
    }
  }

  async function demo() {
    setDemoBusy(true);
    try {
      await loginDemo();
      router.replace('/home');
    } catch {
      /* error surfaces from the store */
    } finally {
      setDemoBusy(false);
    }
  }

  return (
    <div>
      <form className="mt-5 flex flex-col gap-3.5" onSubmit={submit} noValidate>
        <Input label="Email" type="email" placeholder="you@university.edu" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Password" type="password" placeholder="••••••••" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {(fieldError || error) && (
          <p role="alert" className="rounded-xl border border-[rgba(255,92,108,0.3)] bg-[rgba(255,92,108,0.1)] px-3.5 py-2.5 text-[13px] text-[#FF8A96]">
            {fieldError ?? error}
          </p>
        )}
        <Button type="submit" loading={busy} className="mt-1 w-full">Continue</Button>
      </form>
      {demoEnabled && (
        <>
          <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-[0.08em] text-[#79839A]" aria-hidden>
            <span className="h-px flex-1 bg-white/10" /> or <span className="h-px flex-1 bg-white/10" />
          </div>
          <Button variant="secondary" loading={demoBusy} className="w-full" onClick={demo}>
            Try the sample account
          </Button>
        </>
      )}
      <p className="mt-4 text-center text-xs text-[#79839A]">
        New to DigiTwin? <Link href="/register" className="text-[#B9B0FF] hover:text-white">Create an account</Link>
      </p>
    </div>
  );
}
