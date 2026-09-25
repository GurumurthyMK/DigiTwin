'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function LoginForm() {
  return (
    <form className="mt-5 flex flex-col gap-3.5" onSubmit={(e) => e.preventDefault()}>
      <Input label="Email" type="email" placeholder="you@university.edu" autoComplete="email" />
      <Input label="Password" type="password" placeholder="••••••••" autoComplete="current-password" />
      <Button type="submit" className="mt-1 w-full">Continue</Button>
    </form>
  );
}
