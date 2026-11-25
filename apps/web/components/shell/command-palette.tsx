'use client';

import { useEffect, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Bell, CalendarDays, Search, Sparkles, Wand2 } from 'lucide-react';
import { primaryNav, secondaryNav } from '@/lib/nav';
import { Modal } from '@/components/ui/modal';

interface Action {
  label: string;
  hint: string;
  icon: typeof Search;
  href: string;
}

const ACTIONS: Action[] = [
  { label: "Open today's plan", hint: 'study · today', icon: CalendarDays, href: '/study?view=today' },
  { label: 'Review the week', hint: 'study · week', icon: CalendarDays, href: '/study?view=week' },
  { label: 'Ask the assistant', hint: 'ai workspace', icon: Sparkles, href: '/ai' },
  { label: 'Check notifications', hint: 'inbox', icon: Bell, href: '/notifications' },
  { label: 'Review adaptations', hint: 'roadmap', icon: Wand2, href: '/roadmap' },
];

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open ]);

  const q = query.toLowerCase();
  const allSections = [...primaryNav, ...secondaryNav];
  const sections = allSections.filter((n) => n.label.toLowerCase().includes(q));
  const actions = ACTIONS.filter((a) => `${a.label} ${a.hint}`.toLowerCase().includes(q));

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Jump to" description="Sections and quick actions. ⌘K anywhere.">
      <CommandBody query={query} setQuery={setQuery} sections={sections} actions={actions} onNavigate={() => onOpenChange(false)} />
    </Modal>
  );
}

function CommandBody({
  query,
  setQuery,
  sections,
  actions,
  onNavigate,
}: {
  query: string;
  setQuery: (v: string) => void;
  sections: typeof primaryNav;
  actions: Action[];
  onNavigate: () => void;
}) {
  const router = useRouter();
  const [active, setActive] = useState(0);
  const flat = [
    ...actions.map((a) => ({ href: a.href, label: a.label })),
    ...sections.map((s) => ({ href: s.href, label: s.label })),
  ];
  useEffect(() => setActive(0), [query]);
  function go(href: string) {
    onNavigate();
    router.push(href);
  }
  function onKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(flat.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flat[Math.min(active, flat.length - 1)];
      if (target) go(target.href);
    }
  }
  return (
    <div>
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3">
        <Search className="size-4 text-[#79839A]" aria-hidden />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a section or action…"
          aria-label="Search sections and actions"
          className="h-10 w-full bg-transparent text-sm text-white placeholder:text-[#79839A] focus:outline-none"
        />
      </div>
      {actions.length > 0 && (
        <>
          <p className="mb-1 mt-3 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#79839A]">Actions</p>
          <ul className="max-h-48 overflow-y-auto" role="listbox" aria-label="Actions">
            {actions.map((a, i) => (
              <li key={a.label}>
                <button
                  type="button"
                  onClick={() => go(a.href)}
                  onMouseEnter={() => setActive(i)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-[#F2F4F8] hover:bg-white/[0.06] ${active === i ? 'bg-white/[0.06]' : ''}`}
                >
                  <a.icon className="size-4 text-[#42D9FF]" aria-hidden />
                  <span className="flex-1">{a.label}</span>
                  <span className="text-xs text-[#79839A]">{a.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mb-1 mt-3 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#79839A]">Sections</p>
      <ul className="max-h-56 overflow-y-auto" role="listbox" aria-label="Sections">
        {sections.map((r, i) => {
          const index = actions.length + i;
          return (
            <li key={r.href}>
              <button
                type="button"
                onClick={() => go(r.href)}
                onMouseEnter={() => setActive(index)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-[#F2F4F8] hover:bg-white/[0.06] ${active === index ? 'bg-white/[0.06]' : ''}`}
              >
                <r.icon className="size-4 text-[#9AA3B2]" aria-hidden />
                <span className="flex-1">{r.label}</span>
                <ArrowRight className="size-3.5 text-[#79839A]" aria-hidden />
              </button>
            </li>
          );
        })}
        {sections.length === 0 && actions.length === 0 && (
          <li className="px-3 py-6 text-center text-[13px] text-[#79839A]">Nothing matches “{query}”.</li>
        )}
      </ul>
    </div>
  );
}

export function ContentContainer({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 sm:px-6">{children}</div>;
}
