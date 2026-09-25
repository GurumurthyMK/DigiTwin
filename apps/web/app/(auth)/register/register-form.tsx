'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/lib/auth-store';

export function RegisterForm() {
  const router = useRouter();
  const { register, error } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setFieldError('Tell us your name and email.');
      return;
    }
    if (password.length < 8) {
      setFieldError('Use a password of at least 8 characters.');
      return;
    }
    setFieldError(null);
    setBusy(true);
    try {
      await register(email.trim(), password, name.trim());
      router.replace('/onboarding');
    } catch {
      /* error surfaces from the store */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <form className="mt-5 flex flex-col gap-3.5" onSubmit={submit} noValidate>
        <Input label="Full name" placeholder="Aarav Sharma" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="Email" type="email" placeholder="you@university.edu" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Password" type="password" placeholder="At least 8 characters" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {(fieldError || error) && (
          <p role="alert" className="rounded-xl border border-[rgba(255,92,108,0.3)] bg-[rgba(255,92,108,0.1)] px-3.5 py-2.5 text-[13px] text-[#FF8A96]">
            {fieldError ?? error}
          </p>
        )}
        <Button type="submit" loading={busy} className="mt-1 w-full">Create account</Button>
      </form>
      <p className="mt-4 text-center text-xs text-[#5F6879]">
        Already have an account? <Link href="/login" className="text-[#B9B0FF] hover:text-white">Sign in</Link>
      </p>
    </div>
  );
}
