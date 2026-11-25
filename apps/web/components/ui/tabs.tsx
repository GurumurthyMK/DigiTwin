'use client';

import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

export function Tabs({
  defaultValue,
  value,
  items,
  onValueChange,
}: {
  defaultValue?: string;
  value?: string;
  items: { value: string; label: string; content?: React.ReactNode }[];
  onValueChange?: (v: string) => void;
}) {
  return (
    <TabsPrimitive.Root defaultValue={defaultValue} value={value} onValueChange={onValueChange}>
      {/* Narrow screens scroll the tab strip instead of widening the page. */}
      <div className="-mb-1 max-w-full overflow-x-auto pb-1">
        <TabsPrimitive.List
          aria-label="Tabs"
          className="inline-flex items-center gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1"
        >
          {items.map((t) => (
            <TabsPrimitive.Trigger
              key={t.value}
              value={t.value}
              className={cn(
                'whitespace-nowrap rounded-lg px-3.5 py-1.5 text-[13px] font-medium text-[#9AA3B2] transition-colors',
                'hover:text-[#F2F4F8] data-[state=active]:bg-[rgba(109,93,251,0.2)] data-[state=active]:text-white',
              )}
            >
              {t.label}
            </TabsPrimitive.Trigger>
          ))}
        </TabsPrimitive.List>
      </div>
      {items.map(
        (t) =>
          t.content !== undefined && (
            <TabsPrimitive.Content key={t.value} value={t.value} className="pt-4 focus:outline-none">
              {t.content}
            </TabsPrimitive.Content>
          ),
      )}
    </TabsPrimitive.Root>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  ariaLabel: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="inline-flex items-center gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-colors',
              active ? 'bg-[rgba(109,93,251,0.2)] text-white' : 'text-[#9AA3B2] hover:text-[#F2F4F8]',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
