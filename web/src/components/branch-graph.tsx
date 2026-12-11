import type { RunStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

import { STATUS_STYLES } from './status';

// The mark's branch fork, drawn down the side of each batch: one trunk, a branch per run.
// Each row's node sits level with its title line, 22 px from the top.

export const BatchNode = () => (
  <span className="relative w-9 shrink-0 self-stretch" aria-hidden="true">
    <span className="absolute top-1/2 left-[5px] size-[13px] -translate-y-1/2 rounded-full border-2 border-graph bg-surface" />
    <span className="absolute top-[calc(50%+6px)] -bottom-2 left-[11px] w-px bg-graph" />
  </span>
);

interface BranchNodeProps {
  readonly status: RunStatus;
  readonly last: boolean;
}

export const BranchNode = ({ status, last }: BranchNodeProps) => (
  <span className="relative w-9 shrink-0" aria-hidden="true">
    {last ? null : <span className="absolute top-0 bottom-0 left-[11px] w-px bg-graph" />}
    <span className="absolute top-0 left-[11px] h-[23px] w-[12px] rounded-bl-[9px] border-b border-l border-graph" />
    <span
      className={cn(
        'absolute top-[17px] left-[21px] size-[11px] rounded-full ring-[3px] ring-surface transition-colors duration-300',
        STATUS_STYLES[status].dot,
      )}
    >
      {status === 'running' ? (
        <span className="absolute inset-0 animate-pulse-ring rounded-full bg-status-running-dot" />
      ) : null}
    </span>
  </span>
);
