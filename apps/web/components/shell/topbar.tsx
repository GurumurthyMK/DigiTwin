'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Command, Hexagon, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { primaryNav, secondaryNav } from '@/lib/nav';
import { cn } from '@/lib/utils';
import { IconButton } from '@/components/ui/icon-button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { AppNotification } from '@/lib/ecosystem-types';
import { CommandPalette } from './command-palette';

export function Topbar() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#0B0D12]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-3 px-4 sm:px-6">
        <Link href="/home" className="flex items-center gap-2 lg:hidden" aria-label="DigiTwin home">
          <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#6D5DFB] to-[#42D9FF]">
            <Hexagon className="size-3.5 text-white" aria-hidden />
          </span>
          <span className="text-sm font-semibold">DigiTwin</span>
        </Link>
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="hidden h-9 flex-1 items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-[13px] text-[#79839A] transition-colors hover:border-white/15 hover:text-[#9AA3B2] sm:flex sm:max-w-sm"
          aria-label="Open command palette"
        >
          <Search className="size-3.5" aria-hidden />
          <span className="flex-1 text-left">Search, jump to, or ask…</span>
          <kbd className="flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10.5px] text-[#79839A]">
            <Command className="size-3" aria-hidden />K
          </kbd>
        </button>
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="flex h-9 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-[13px] text-[#79839A] sm:hidden"
          aria-label="Open search"
        >
          <Search className="size-4" aria-hidden />
          Search…
        </button>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <NotificationBell />
        </div>
      </div>
      <MobileNav />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </header>
  );
}

function NotificationBell() {
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Derived digest on shell mount — deadlines, missed work.
  useEffect(() => {
    if (!token) return;
    api.post('/api/v1/notifications/digest', {}, token)
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
        void queryClient.invalidateQueries({ queryKey: ['unread-count'] });
      })
      .catch(() => {});
  }, [token, queryClient]);

  const count = useQuery({
    queryKey: ['unread-count'],
    queryFn: () => api.get<{ unread: number }>('/api/v1/notifications/unread-count', token),
    enabled: !!token,
    refetchInterval: 60_000,
  });
  const recent = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<AppNotification[]>('/api/v1/notifications', token),
    enabled: open && !!token,
  });
  const readAll = useMutation({
    mutationFn: () => api.post('/api/v1/notifications/read-all', {}, token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
  });

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open ]);

  const unread = count.data?.unread ?? 0;

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <IconButton label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'} onClick={() => setOpen((v) => !v)}>
          <Bell />
        </IconButton>
        {unread > 0 && (
          <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-[#6D5DFB] text-[9px] font-bold text-white" aria-hidden>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </div>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-white/10 bg-[#171B24] shadow-[0_16px_48px_rgba(0,0,0,0.5)]" role="dialog" aria-label="Notifications">
          <div className="flex items-center justify-between px-4 py-3">
            <p className="text-[13px] font-semibold text-white">Notifications</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => readAll.mutate()} className="text-xs text-[#B9B0FF] hover:text-white">Mark all read</button>
              <Link href="/notifications" onClick={() => setOpen(false)} className="text-xs text-[#B9B0FF] hover:text-white">View all</Link>
            </div>
          </div>
          <ul className="max-h-80 overflow-y-auto border-t border-white/[0.06]">
            {recent.isLoading && <li className="px-4 py-6 text-center text-[13px] text-[#79839A]">Loading…</li>}
            {recent.data?.length === 0 && <li className="px-4 py-6 text-center text-[13px] text-[#79839A]">All caught up.</li>}
            {recent.data?.slice(0, 8).map((n) => (
              <li key={n.id} className={cn('border-b border-white/[0.04] px-4 py-3', n.read_at === null && 'bg-[rgba(109,93,251,0.07)]')}>
                <p className="text-[13px] font-medium text-white">{n.title}</p>
                {n.body && <p className="mt-0.5 line-clamp-2 text-xs text-[#9AA3B2]">{n.body}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const items = [...primaryNav];
  return (
    <nav aria-label="Primary" className="border-t border-white/[0.06] lg:hidden">
      <ul className="scrollbar-thin flex gap-1 overflow-x-auto px-3 py-2">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium',
                  active ? 'bg-[rgba(109,93,251,0.18)] text-white' : 'text-[#9AA3B2]',
                )}
              >
                <item.icon className="size-3.5" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
        {secondaryNav.map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium',
                  active ? 'bg-[rgba(109,93,251,0.18)] text-white' : 'text-[#9AA3B2]',
                )}
              >
                <item.icon className="size-3.5" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
