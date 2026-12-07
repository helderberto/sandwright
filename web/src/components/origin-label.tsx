import { originLabel } from '@/lib/origins';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

export const OriginLabel = ({
  run,
  className,
}: {
  readonly run: RunRecord;
  readonly className?: string;
}) =>
  run.origin === null ? null : (
    <span
      title={`Origin: ${originLabel(run.origin)}`}
      className={cn(
        'inline-flex h-5 shrink-0 items-center rounded-sm border px-1.5 text-[0.6875rem] font-medium whitespace-nowrap text-muted-foreground',
        className,
      )}
    >
      {originLabel(run.origin)}
    </span>
  );
