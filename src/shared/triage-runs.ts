import { RUN_STATUS } from './constants.ts';
import { isHeld } from './held-run.ts';
import { ENDED_SHORT, linksOf, needsYou, type RunLinks } from './needs-you.ts';
import type { LinkStates, RunTriage, Supersession } from './task-types.ts';
import type { RunRecord } from './types.ts';

// The fields the rule reads, so the dashboard page's mirror of RunRecord fits too.
export type TriageRecord = Pick<
  RunRecord,
  'id' | 'repo' | 'brief' | 'status' | 'error' | 'queuedAt' | 'resolvedAt' | 'prUrl' | 'issueUrl'
> &
  Partial<Pick<RunRecord, 'blockedHosts' | 'proposal' | 'handoff'>> & {
    readonly issue: { readonly number: number } | null;
  };

const taskKey = (run: TriageRecord) =>
  run.issue === null
    ? JSON.stringify([run.repo, 'brief', run.brief])
    : JSON.stringify([run.repo, 'issue', run.issue.number]);

const oldestFirst = (a: TriageRecord, b: TriageRecord) =>
  a.queuedAt.localeCompare(b.queuedAt) || a.id.localeCompare(b.id);

const supersession = ({
  run,
  later,
  links,
}: {
  run: TriageRecord;
  later: readonly TriageRecord[];
  links: RunLinks;
}): Supersession | null => {
  const done = later.find(({ status }) => status === RUN_STATUS.done);
  if (done !== undefined && ENDED_SHORT.includes(run.status)) {
    return { runId: done.id, url: done.prUrl };
  }
  const closed = run.issue !== null && links.issueClosed === true;
  return closed && (ENDED_SHORT.includes(run.status) || isHeld(run))
    ? { runId: null, url: run.issueUrl }
    : null;
};

const triageTask = ({ runs, states }: { runs: readonly TriageRecord[]; states: LinkStates }) =>
  runs.map((run, i): [string, RunTriage] => {
    const links = linksOf({ run, states });
    const supersededBy = supersession({ run, later: runs.slice(i + 1), links });
    // A run the budget never started isn't an attempt: the one before stays the latest.
    const latest = runs.slice(i + 1).every(({ status }) => status === RUN_STATUS.notStarted);
    const entry = latest && supersededBy === null ? needsYou({ run, links }) : null;
    return [
      run.id,
      {
        attention: entry !== null,
        needsYou: entry,
        earlier: runs
          .slice(0, i)
          .toReversed()
          .map(({ id, status, queuedAt }) => ({ id, status, queuedAt })),
        supersededBy,
      },
    ];
  });

const UNKNOWN: LinkStates = { pulls: {}, closedIssues: [] };

// The one rule for Needs attention, shared by the dashboard, sandwright runs and sandwright mcp.
// states is for a caller that read issues and pull requests on the host; records alone don't hold it.
export const triageRuns = ({
  runs,
  states = UNKNOWN,
}: {
  runs: readonly TriageRecord[];
  states?: LinkStates;
}): ReadonlyMap<string, RunTriage> =>
  new Map(
    [...Map.groupBy(runs, taskKey).values()].flatMap((task) =>
      triageTask({ runs: task.toSorted(oldestFirst), states }),
    ),
  );
