import type { ReactNode } from 'react';
import { PageEnter } from '@/components/motion/entrance';

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <PageEnter>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#7FE3FF]">{eyebrow}</p>
          )}
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px] sm:leading-[34px]">{title}</h1>
          {description && <p className="mt-1.5 text-sm leading-6 text-[#9AA3B2]">{description}</p>}
        </div>
        {action && <div className="flex items-center gap-2">{action}</div>}
      </div>
    </PageEnter>
  );
}
