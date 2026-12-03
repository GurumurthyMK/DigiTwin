'use client';

import { useId } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Option {
  value: string;
  label: string;
}

export function Select({
  label,
  placeholder = 'Select…',
  options,
  value,
  onValueChange,
}: {
  label?: string;
  placeholder?: string;
  options: Option[];
  value?: string;
  onValueChange?: (v: string) => void;
}) {
  const labelId = useId();
  return (
    <div className="block">
      {label && <span id={labelId} className="mb-1.5 block text-[12.5px] font-medium text-[#9AA3B2]">{label}</span>}
      <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
        <SelectPrimitive.Trigger
          aria-labelledby={label ? labelId : undefined}
          aria-label={label ? undefined : placeholder}
          className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-[#F2F4F8] transition-colors hover:border-white/15 focus:border-[rgba(109,93,251,0.65)] focus:outline-none data-[placeholder]:text-[#79839A]"
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon>
            <ChevronDown className="size-4 text-[#79839A]" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            className="z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-white/10 bg-[#171B24] p-1 shadow-[0_16px_48px_rgba(0,0,0,0.5)]"
          >
            <SelectPrimitive.Viewport>
              {options.map((o) => (
                <SelectPrimitive.Item
                  key={o.value}
                  value={o.value}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13px] text-[#F2F4F8]',
                    'outline-none hover:bg-white/[0.06] focus:bg-white/[0.06]',
                  )}
                >
                  <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator>
                    <Check className="size-3.5 text-[#42D9FF]" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}
