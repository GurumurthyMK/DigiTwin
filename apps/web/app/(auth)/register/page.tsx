import type { Metadata } from 'next';
import { Hexagon } from 'lucide-react';
import Link from 'next/link';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { RegisterForm } from './register-form';

export const metadata: Metadata = { title: 'Create account' };

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link href="/login" className="mb-8 flex items-center gap-2.5" aria-label="DigiTwin sign in">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#6D5DFB] to-[#42D9FF]">
            <Hexagon className="size-4 text-white" aria-hidden />
          </span>
          <span className="text-[16px] font-semibold tracking-tight">DigiTwin</span>
        </Link>
        <Card>
          <CardTitle className="text-lg">Create your account</CardTitle>
          <CardDescription>Thirty seconds now — your Twin does the rest.</CardDescription>
          <RegisterForm />
        </Card>
      </div>
    </main>
  );
}
