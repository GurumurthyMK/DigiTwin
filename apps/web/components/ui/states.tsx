import type { LucideIcon } from 'lucide-react';
import { Inbox, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './button';

function StateShell({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
        <Icon className="size-5 text-[#9AA3B2]" aria-hidden />
      </span>
      <h3 className="mt-4 text-[15px] font-semibold text-[#F2F4F8]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[13px] leading-5 text-[#9AA3B2]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function EmptyState({
  title = 'Nothing here yet',
  description = 'When there is something to show, it will appear here.',
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <StateShell
      icon={Inbox}
      title={title}
      description={description}
      action={actionLabel ? <Button variant="secondary" size="sm" onClick={onAction}>{actionLabel}</Button> : undefined}
    />
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this section. Check your connection and try again.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <StateShell
      icon={TriangleAlert}
      title={title}
      description={description}
      action={onRetry ? <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button> : undefined}
    />
  );
}
