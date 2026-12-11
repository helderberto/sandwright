import { originLabel } from '@/lib/origins';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

interface OriginLabelProps {
  readonly run: RunRecord;
  readonly className?: string;
}

export const OriginLabel = ({ run, className }: OriginLabelProps) =>
  run.origin === null ? null : (
    <span
      title={`Origin: ${originLabel(run.origin)}`}
      className={cn(
        'inline-flex h-5 shrink-0 items-center rounded-sm border px-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground',
        className,
      )}
    >
      {originLabel(run.origin)}
    </span>
  );
