'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Hexagon } from 'lucide-react';
import { primaryNav, secondaryNav } from '@/lib/nav';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui/avatar';
import { useAuth } from '@/lib/auth-store';
import { useTwin } from '@/components/providers';

export function Sidebar() {
  const pathname = usePathname();
  const user = useAuth((s) => s.user);
  const twinQuery = useTwin();
  const goalLabel = twinQuery.data?.goal ? `${twinQuery.data.goal.target_role} · ${twinQuery.data.goal.timeline_months}mo` : 'No goal yet';
  return (
    <aside
      aria-label="Primary navigation"
      className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-white/[0.06] bg-[#0B0D12]/80 px-3 py-5 lg:flex"
    >
      <Link href="/home" className="mb-6 flex items-center gap-2.5 px-2" aria-label="DigiTwin home">
        <span className="flex size-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#6D5DFB] to-[#42D9FF]">
          <Hexagon className="size-4 text-white" aria-hidden />
        </span>
        <span className="text-[15px] font-semibold tracking-tight">DigiTwin</span>
      </Link>

      <nav className="flex flex-1 flex-col gap-5 overflow-y-auto scrollbar-thin" aria-label="Sections">
        <div>
          <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-[0.08em] text-[#5F6879]">Workspace</p>
          <ul className="flex flex-col gap-0.5">
            {primaryNav.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors',
                      active
                        ? 'bg-[rgba(109,93,251,0.16)] text-white'
                        : 'text-[#9AA3B2] hover:bg-white/[0.05] hover:text-white',
                    )}
                  >
                    <item.icon className="size-4 shrink-0" aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    {item.badge && (
                      <span className="rounded-full bg-[rgba(109,93,251,0.25)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#C9C2FF]">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-[0.08em] text-[#5F6879]">Account</p>
          <ul className="flex flex-col gap-0.5">
            {secondaryNav.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors',
                      active
                        ? 'bg-[rgba(109,93,251,0.16)] text-white'
                        : 'text-[#9AA3B2] hover:bg-white/[0.05] hover:text-white',
                    )}
                  >
                    <item.icon className="size-4 shrink-0" aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5">
        <Avatar name={user?.display_name ?? 'Student'} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-white">{user?.display_name ?? 'Student'}</p>
          <p className="truncate text-xs text-[#5F6879]">{goalLabel}</p>
        </div>
      </div>
    </aside>
  );
}
