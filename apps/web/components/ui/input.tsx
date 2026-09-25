import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Input({ label, hint, error, id, className, ...props }: InputProps) {
  const inputId = id ?? props.name;
  return (
    <label className="block" htmlFor={inputId}>
      {label && (
        <span className="mb-1.5 block text-[12.5px] font-medium text-[#9AA3B2]">{label}</span>
      )}
      <input
        id={inputId}
        className={cn(
          'h-10 w-full rounded-xl border bg-white/[0.04] px-3.5 text-sm text-[#F2F4F8] placeholder:text-[#5F6879]',
          'transition-colors focus:border-[rgba(109,93,251,0.65)] focus:outline-none',
          error ? 'border-[rgba(255,92,108,0.5)]' : 'border-white/10 hover:border-white/15',
          className,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        {...props}
      />
      {error ? (
        <span id={`${inputId}-error`} role="alert" className="mt-1.5 block text-xs text-[#FF8A96]">
          {error}
        </span>
      ) : hint ? (
        <span id={`${inputId}-hint`} className="mt-1.5 block text-xs text-[#5F6879]">
          {hint}
        </span>
      ) : null}
    </label>
  );
}
