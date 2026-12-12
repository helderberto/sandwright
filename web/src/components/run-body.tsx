import { useRunLog } from '@/hooks/use-run-log';
import { useRunWork } from '@/hooks/use-run-work';
import type { ActOnRun, ResolveRuns } from '@/lib/run-actions';
import type { RunNote, RunRecord } from '@/lib/types';

import { LogViewer } from './log-viewer';
import { ResolvedReason } from './resolved-badge';
import { RunLinks } from './run-links';
import { RunTries } from './run-tries';
import { RunActionBar } from './run-action-bar';
import { RunBatch } from './run-batch';
import { RunDeviceHistory } from './run-device-history';
import { RunChanges } from './run-changes';
import { RunDetails } from './run-details';
import { RunFailure } from './run-failure';
import { RunAttempts } from './run-attempts';
import { RunHandoff } from './run-handoff';
import { RunNextNote } from './run-next-note';
import { RunPasses } from './run-passes';
import { RunProposal } from './run-proposal';
import { RunResolve } from './run-resolve';
import { RunReviews } from './run-reviews';
import { RunSwitches } from './run-switches';
import { RunTimeline } from './run-timeline';
import { RunWork } from './run-work';

interface RunWorkSectionProps {
  readonly run: RunRecord;
}

const RunWorkSection = ({ run }: RunWorkSectionProps) => {
  const work = useRunWork({ id: run.id, live: run.status === 'running' });
  return <RunWork work={work} />;
};

interface RunBodyProps {
  readonly run: RunRecord;
  readonly runs: readonly RunRecord[];
  readonly notes: readonly RunNote[];
  readonly now: number;
  readonly follow: boolean;
  readonly onFollowChange: (follow: boolean) => void;
  readonly onResolve: ResolveRuns | null;
  readonly onAct: ActOnRun | null;
  readonly onOpen: (id: string) => void;
}

export const RunBody = ({
  run,
  runs,
  notes,
  now,
  follow,
  onFollowChange,
  onResolve,
  onAct,
  onOpen,
}: RunBodyProps) => {
  const log = useRunLog({ id: run.id, live: run.status === 'running' });
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-4 pb-6 sm:px-6">
      <RunActionBar run={run} onAct={onAct} />
      <RunNextNote run={run} notes={notes} now={now} onAct={onAct} />
      <RunFailure run={run} lines={log.lines ?? []} />
      <RunResolve run={run} onResolve={onResolve} />
      <ResolvedReason run={run} className="text-sm" />
      <RunTries run={run} onOpen={onOpen} />
      <RunAttempts run={run} runs={runs} now={now} onOpen={onOpen} />
      <RunLinks run={run} />
      <RunProposal run={run} />
      <RunHandoff run={run} />
      <RunWorkSection run={run} />
      <RunChanges key={run.id} run={run} />
      <RunBatch run={run} now={now} onOpen={onOpen} />
      <RunDeviceHistory run={run} now={now} />
      <RunDetails run={run} now={now} />
      <RunTimeline run={run} now={now} />
      <RunSwitches run={run} />
      <RunPasses run={run} now={now} />
      <RunReviews run={run} />
      <LogViewer run={run} log={log} follow={follow} onFollowChange={onFollowChange} />
    </div>
  );
};
