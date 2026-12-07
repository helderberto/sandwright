import { CheckCheckIcon } from 'lucide-react';

import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

export const ResolvedBadge = ({
  run,
  className,
}: {
  readonly run: RunRecord;
  readonly className?: string;
}) =>
  run.resolvedAt === null ? null : (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground',
        className,
      )}
    >
      <CheckCheckIcon className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
      Resolved
    </span>
  );

export const ResolvedReason = ({
  run,
  className,
}: {
  readonly run: RunRecord;
  readonly className?: string;
}) =>
  run.resolvedAt === null || run.resolvedReason === null ? null : (
    <p className={cn('text-xs text-muted-foreground', className)}>Resolved: {run.resolvedReason}</p>
  );
