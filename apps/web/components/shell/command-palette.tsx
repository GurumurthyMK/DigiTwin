'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { primaryNav } from '@/lib/nav';
import { Modal } from '@/components/ui/modal';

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

  const results = primaryNav.filter((n) => n.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Jump to" description="Structural placeholder — real search and AI actions arrive in later phases.">
      <CommandBody query={query} setQuery={setQuery} results={results} onNavigate={() => onOpenChange(false)} />
    </Modal>
  );
}

function CommandBody({
  query,
  setQuery,
  results,
  onNavigate,
}: {
  query: string;
  setQuery: (v: string) => void;
  results: typeof primaryNav;
  onNavigate: () => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3">
        <Search className="size-4 text-[#5F6879]" aria-hidden />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a section name…"
          aria-label="Search sections"
          className="h-10 w-full bg-transparent text-sm text-white placeholder:text-[#5F6879] focus:outline-none"
        />
      </div>
      <ul className="mt-2 max-h-64 overflow-y-auto" role="listbox" aria-label="Sections">
        {results.map((r) => (
          <li key={r.href}>
            <a
              href={r.href}
              onClick={onNavigate}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-[#F2F4F8] hover:bg-white/[0.06]"
            >
              <r.icon className="size-4 text-[#9AA3B2]" aria-hidden />
              <span className="flex-1">{r.label}</span>
              <ArrowRight className="size-3.5 text-[#5F6879]" aria-hidden />
            </a>
          </li>
        ))}
        {results.length === 0 && (
          <li className="px-3 py-6 text-center text-[13px] text-[#5F6879]">No sections match “{query}”.</li>
        )}
      </ul>
    </div>
  );
}

export function ContentContainer({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 sm:px-6">{children}</div>;
}
