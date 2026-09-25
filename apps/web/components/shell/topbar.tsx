'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Command, Hexagon, Search } from 'lucide-react';
import { useState } from 'react';
import { primaryNav, secondaryNav } from '@/lib/nav';
import { cn } from '@/lib/utils';
import { IconButton } from '@/components/ui/icon-button';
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
          className="hidden h-9 flex-1 items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-[13px] text-[#5F6879] transition-colors hover:border-white/15 hover:text-[#9AA3B2] sm:flex sm:max-w-sm"
          aria-label="Open command palette"
        >
          <Search className="size-3.5" aria-hidden />
          <span className="flex-1 text-left">Search, jump to, or ask…</span>
          <kbd className="flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10.5px] text-[#5F6879]">
            <Command className="size-3" aria-hidden />K
          </kbd>
        </button>
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="flex h-9 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-[13px] text-[#5F6879] sm:hidden"
          aria-label="Open search"
        >
          <Search className="size-4" aria-hidden />
          Search…
        </button>
        <div className="ml-auto flex items-center gap-2">
          <IconButton label="Notifications (placeholder)">
            <Bell />
          </IconButton>
        </div>
      </div>
      <MobileNav />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </header>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const items = [...primaryNav.slice(0, 5)];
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
