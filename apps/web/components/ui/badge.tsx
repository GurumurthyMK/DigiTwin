import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium tracking-wide [&_svg]:size-3',
  {
    variants: {
      tone: {
        brand: 'border-[rgba(109,93,251,0.3)] bg-[rgba(109,93,251,0.14)] text-[#B9B0FF]',
        accent: 'border-[rgba(66,217,255,0.28)] bg-[rgba(66,217,255,0.1)] text-[#7FE3FF]',
        success: 'border-[rgba(53,208,127,0.28)] bg-[rgba(53,208,127,0.12)] text-[#5FE3A1]',
        warning: 'border-[rgba(255,184,77,0.3)] bg-[rgba(255,184,77,0.12)] text-[#FFC878]',
        danger: 'border-[rgba(255,92,108,0.3)] bg-[rgba(255,92,108,0.12)] text-[#FF8A96]',
        neutral: 'border-white/10 bg-white/[0.05] text-[#9AA3B2]',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export function Badge({
  tone,
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
