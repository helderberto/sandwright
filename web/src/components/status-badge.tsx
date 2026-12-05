import type { RunStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

import { STATUS_STYLES } from './status';

export const PulseDot = ({ className }: { readonly className?: string }) => (
  <span className={cn('relative inline-flex size-2', className)} aria-hidden="true">
    <span className="absolute inset-0 animate-pulse-ring rounded-full bg-status-running-dot" />
    <span className="relative inline-flex size-2 rounded-full bg-status-running-dot" />
  </span>
);

export const StatusMark = ({
  status,
  still = false,
}: {
  readonly status: RunStatus;
  readonly still?: boolean;
}) => {
  const style = STATUS_STYLES[status];
  if (style.icon === null) {
    return still ? (
      <span className="inline-flex size-2 rounded-full bg-current" aria-hidden="true" />
    ) : (
      <PulseDot />
    );
  }
  const Icon = style.icon;
  return <Icon className="size-3.5" strokeWidth={2.25} aria-hidden="true" />;
};

export const StatusBadge = ({
  status,
  className,
}: {
  readonly status: RunStatus;
  readonly className?: string;
}) => {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-300',
        style.text,
        style.tint,
        className,
      )}
    >
      <StatusMark status={status} />
      {style.label}
    </span>
  );
};
