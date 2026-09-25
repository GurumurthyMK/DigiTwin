import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all duration-150 outline-none select-none disabled:pointer-events-none disabled:opacity-45 active:scale-[0.985] [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-[#6D5DFB] text-white hover:bg-[#7D6FFF] shadow-[0_8px_24px_rgba(109,93,251,0.28)] rounded-xl',
        secondary:
          'bg-white/[0.06] text-[#F2F4F8] border border-white/10 hover:bg-white/[0.09] rounded-xl',
        ghost: 'text-[#9AA3B2] hover:text-[#F2F4F8] hover:bg-white/[0.06] rounded-xl',
        subtle: 'bg-[rgba(109,93,251,0.14)] text-[#B9B0FF] hover:bg-[rgba(109,93,251,0.2)] rounded-xl',
        danger:
          'bg-[rgba(255,92,108,0.13)] text-[#FF8A96] border border-[rgba(255,92,108,0.25)] hover:bg-[rgba(255,92,108,0.2)] rounded-xl',
      },
      size: {
        sm: 'h-8 px-3 text-[12.5px]',
        md: 'h-10 px-4 text-[13.5px]',
        lg: 'h-11 px-5 text-sm',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export function Button({ className, variant, size, loading, children, disabled, ...props }: ButtonProps) {
  return (
    <button className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export { buttonVariants };
