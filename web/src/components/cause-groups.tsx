import { groupCommands, sameCauseGroups, type CauseGroup } from '@/lib/same-cause';
import type { ResolveRuns } from '@/lib/run-actions';
import { runTitle } from '@/lib/runs';
import type { RunRecord } from '@/lib/types';

import { CopyButton } from './copy-button';
import { ResolveForm } from './resolve-form';

const Group = ({
  group,
  onOpen,
  onResolve,
}: {
  readonly group: CauseGroup;
  readonly onOpen: (id: string) => void;
  readonly onResolve: ResolveRuns | null;
}) => {
  const resolvable = group.runs
    .filter((run) => run.allowedActions.includes('resolve'))
    .map((run) => run.id);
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
      <pre className="font-sans text-sm break-words whitespace-pre-wrap text-status-failed">
        {group.error}
      </pre>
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
          onResolve={(reason) => onResolve(resolvable, reason)}
        />
      )}
    </section>
  );
};

// Runs that failed the same way: three bugs read as three, not as sixteen bad tasks.
export const CauseGroups = ({
  runs,
  onOpen,
  onResolve = null,
}: {
  readonly runs: readonly RunRecord[];
  readonly onOpen: (id: string) => void;
  // Null when the dashboard can't write, as in LAN mode.
  readonly onResolve?: ResolveRuns | null;
}) => {
  const groups = sameCauseGroups(runs);
  return groups.length === 0 ? null : (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <Group key={group.runs[0]?.id} group={group} onOpen={onOpen} onResolve={onResolve} />
      ))}
    </div>
  );
};
