'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-store';

export function SignOutButton() {
  const router = useRouter();
  const logout = useAuth((s) => s.logout);
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="danger"
      loading={busy}
      onClick={() => {
        setBusy(true);
        void logout().finally(() => router.replace('/login'));
      }}
    >
      <LogOut aria-hidden /> Sign out
    </Button>
  );
}
