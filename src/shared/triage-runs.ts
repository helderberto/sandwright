import { RUN_STATUS } from './constants.ts';
import { isHeld } from './held-run.ts';
import { stopKind } from './stop-kind.ts';
import type { RunTriage, Supersession } from './task-types.ts';
import type { RunRecord, RunStatus } from './types.ts';

// The fields the rule reads, so the dashboard page's mirror of RunRecord fits too.
export type TriageRecord = Pick<
  RunRecord,
  'id' | 'repo' | 'brief' | 'status' | 'error' | 'queuedAt' | 'resolvedAt' | 'prUrl' | 'issueUrl'
> &
  Partial<Pick<RunRecord, 'blockedHosts' | 'proposal' | 'handoff'>> & {
    readonly issue: { readonly number: number } | null;
  };

// Statuses of a run that ended short, for a person to look at until it's resolved.
const ENDED_SHORT: readonly RunStatus[] = [
  RUN_STATUS.failed,
  RUN_STATUS.incomplete,
  RUN_STATUS.blocked,
  RUN_STATUS.stopped,
  RUN_STATUS.interrupted,
];

const taskKey = (run: TriageRecord) =>
  run.issue === null
    ? JSON.stringify([run.repo, 'brief', run.brief])
    : JSON.stringify([run.repo, 'issue', run.issue.number]);

const oldestFirst = (a: TriageRecord, b: TriageRecord) =>
  a.queuedAt.localeCompare(b.queuedAt) || a.id.localeCompare(b.id);

const supersession = ({
  run,
  later,
  isIssueClosed,
}: {
  run: TriageRecord;
  later: readonly TriageRecord[];
  isIssueClosed: (run: TriageRecord) => boolean;
}): Supersession | null => {
  if (!ENDED_SHORT.includes(run.status)) {
    return null;
  }
  const done = later.find(({ status }) => status === RUN_STATUS.done);
  if (done !== undefined) {
    return { runId: done.id, url: done.prUrl };
  }
  return run.issue !== null && isIssueClosed(run) ? { runId: null, url: run.issueUrl } : null;
};

const triageTask = ({
  runs,
  isIssueClosed,
}: {
  runs: readonly TriageRecord[];
  isIssueClosed: (run: TriageRecord) => boolean;
}) =>
  runs.map((run, i): [string, RunTriage] => {
    const supersededBy = supersession({ run, later: runs.slice(i + 1), isIssueClosed });
    // A run the budget never started isn't an attempt: the one before stays the latest.
    const latest = runs.slice(i + 1).every(({ status }) => status === RUN_STATUS.notStarted);
    return [
      run.id,
      {
        attention:
          latest &&
          supersededBy === null &&
          stopKind(run) !== 'machine' &&
          (ENDED_SHORT.includes(run.status) || isHeld(run)) &&
          run.resolvedAt === null,
        earlier: runs
          .slice(0, i)
          .toReversed()
          .map(({ id, status, queuedAt }) => ({ id, status, queuedAt })),
        supersededBy,
      },
    ];
  });

const NEVER_CLOSED = () => false;

// The one rule for Needs attention, shared by the dashboard, sandwright runs and sandwright mcp.
// isIssueClosed is for a caller that read issue state on the host; records alone don't hold it.
export const triageRuns = ({
  runs,
  isIssueClosed = NEVER_CLOSED,
}: {
  runs: readonly TriageRecord[];
  isIssueClosed?: (run: TriageRecord) => boolean;
}): ReadonlyMap<string, RunTriage> =>
  new Map(
    [...Map.groupBy(runs, taskKey).values()].flatMap((task) =>
      triageTask({ runs: task.toSorted(oldestFirst), isIssueClosed }),
    ),
  );
