import { CheckCheckIcon } from 'lucide-react';

import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

interface ResolvedBadgeProps {
  readonly run: RunRecord;
  readonly className?: string;
}

export const ResolvedBadge = ({ run, className }: ResolvedBadgeProps) =>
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

interface ResolvedReasonProps {
  readonly run: RunRecord;
  readonly className?: string;
}

export const ResolvedReason = ({ run, className }: ResolvedReasonProps) =>
  run.resolvedAt === null || run.resolvedReason === null ? null : (
    <p className={cn('text-xs text-muted-foreground', className)}>Resolved: {run.resolvedReason}</p>
  );
