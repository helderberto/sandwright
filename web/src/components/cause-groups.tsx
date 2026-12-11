import { groupCommands, sameCauseGroups, type CauseGroup } from '#/run-view';
import { present } from '@/lib/activity';
import { recommendedStep } from '@/lib/quick-actions';
import type { ActOnRuns, ResolveRuns } from '@/lib/run-actions';
import { runTitle } from '#/run-view';
import type { RunAction, RunRecord } from '@/lib/types';

import { ConfirmAction } from './confirm-action';
import { CopyButton } from './copy-button';
import { ResolveForm } from './resolve-form';
import { RunErrorCause } from './run-error-cause';

const allowing = (runs: readonly RunRecord[], action: RunAction) =>
  runs.filter((run) => run.allowedActions.includes(action)).map((run) => run.id);

const runsLabel = (count: number) => (count === 1 ? '1 run' : `${count} runs`);

const STEP_LABELS = { continue: 'Continue', retry: 'Retry' } as const;

interface RunNamesProps {
  readonly runs: readonly RunRecord[];
}

const RunNames = ({ runs }: RunNamesProps) => (
  <ul className="basis-full list-disc pl-5 text-sm">
    {runs.map((run) => (
      <li key={run.id}>{runTitle(run)}</li>
    ))}
  </ul>
);

interface StepAllProps {
  readonly runs: readonly RunRecord[];
  readonly onBulk: ActOnRuns;
}

// The group's recommended step for all its runs, when that step is Continue or Retry.
const StepAll = ({ runs, onBulk }: StepAllProps) => {
  const [first] = runs;
  const step = first === undefined ? 'resolve' : recommendedStep(first);
  if (step === 'resolve') {
    return null;
  }
  const ids = allowing(runs, step);
  const label = STEP_LABELS[step];
  return ids.length === 0 ? null : (
    <ConfirmAction
      label={`${label} all ${ids.length}`}
      question={`${label} ${runsLabel(ids.length)}?`}
      pendingLabel={`${present(step)}…`}
      detail={<RunNames runs={runs.filter((run) => ids.includes(run.id))} />}
      onConfirm={() => onBulk({ action: step, ids })}
    />
  );
};

interface BulkActionsProps {
  readonly runs: readonly RunRecord[];
  readonly onBulk: ActOnRuns;
}

const BulkActions = ({ runs, onBulk }: BulkActionsProps) => {
  const discardable = allowing(runs, 'discard');
  return (
    <div className="flex flex-wrap gap-2">
      <StepAll runs={runs} onBulk={onBulk} />
      {discardable.length === 0 ? null : (
        <ConfirmAction
          label={`Discard all ${discardable.length}`}
          question={`Discard ${runsLabel(discardable.length)}? Their branches and unmerged commits are deleted.`}
          pendingLabel="Discarding…"
          onConfirm={() => onBulk({ action: 'discard', ids: discardable })}
        />
      )}
    </div>
  );
};

interface GroupProps {
  readonly group: CauseGroup;
  readonly onOpen: (id: string) => void;
  readonly onResolve: ResolveRuns | null;
  readonly onBulk: ActOnRuns | null;
}

const Group = ({ group, onOpen, onResolve, onBulk }: GroupProps) => {
  const resolvable = allowing(group.runs, 'resolve');
  const [first] = group.runs;
  const title = `${group.runs.length} runs, same cause`;
  const commands = groupCommands(group);
  const count = commands === '' ? 0 : commands.split('\n').length;
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-2 rounded-xl border border-status-failed/30 bg-surface p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {count === 0 ? null : (
          <CopyButton
            value={commands}
            label={`Copy all ${count} commands`}
            text="Copy all commands"
          />
        )}
      </div>
      {first === undefined ? null : (
        <div className="text-status-failed">
          <RunErrorCause run={first} />
        </div>
      )}
      <ul className="flex flex-wrap gap-1.5">
        {group.runs.map((run) => (
          <li key={run.id}>
            <button
              type="button"
              className="rounded-md border px-2 py-0.5 text-xs hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
              onClick={() => {
                onOpen(run.id);
              }}
            >
              {runTitle(run)}
            </button>
          </li>
        ))}
      </ul>
      {onResolve === null || resolvable.length === 0 ? null : (
        <ResolveForm
          label={`Resolve all ${resolvable.length}`}
          confirm={`Resolve ${runsLabel(resolvable.length)}?`}
          onResolve={(reason) => onResolve(resolvable, reason)}
        />
      )}
      {onBulk === null ? null : <BulkActions runs={group.runs} onBulk={onBulk} />}
    </section>
  );
};

interface CauseGroupsProps {
  readonly runs: readonly RunRecord[];
  readonly onOpen: (id: string) => void;
  // Null when the dashboard can't write, as in LAN mode.
  readonly onResolve?: ResolveRuns | null;
  readonly onBulk?: ActOnRuns | null;
}

// Runs that failed the same way: three bugs read as three, not as sixteen bad tasks.
export const CauseGroups = ({
  runs,
  onOpen,
  onResolve = null,
  onBulk = null,
}: CauseGroupsProps) => {
  const groups = sameCauseGroups(runs);
  return groups.length === 0 ? null : (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <Group
          key={group.runs[0]?.id}
          group={group}
          onOpen={onOpen}
          onResolve={onResolve}
          onBulk={onBulk}
        />
      ))}
    </div>
  );
};
