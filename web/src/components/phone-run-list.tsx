import { TAP } from '@/lib/phone';
import { repoName, runTitle, waitText } from '#/run-view';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { StatusBadge } from './status-badge';

interface PhoneRunListProps {
  readonly runs: readonly RunRecord[];
  readonly empty: string;
  readonly onOpen: (id: string) => void;
}

// One run per row, each a full-width tap that opens it.
export const PhoneRunList = ({ runs, empty, onOpen }: PhoneRunListProps) =>
  runs.length === 0 ? (
    <p className="py-10 text-center text-sm text-muted-foreground">{empty}</p>
  ) : (
    <ul className="flex flex-col divide-y rounded-xl border bg-surface">
      {runs.map((run) => (
        <li key={run.id}>
          <button
            type="button"
            className={cn(
              TAP,
              'flex w-full flex-col items-start gap-1 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-ring',
            )}
            onClick={() => {
              onOpen(run.id);
            }}
          >
            <span className="font-medium break-words">{runTitle(run)}</span>
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <StatusBadge status={run.status} />
              {repoName(run.repo)}
            </span>
            {waitText(run) === null ? null : (
              <span className="text-xs text-muted-foreground">{waitText(run)}</span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
