import { EllipsisIcon } from 'lucide-react';
import { useState } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { liveBatch, runCommand, staleRuns, type LiveBatch } from '@/lib/project-actions';
import { filterByProject } from '@/lib/projects';
import type { ActOnRun, ResolveRuns } from '@/lib/run-actions';
import { runTitle } from '@/lib/runs';
import type { ReadyIssues, RunRecord } from '@/lib/types';

import { ProjectConfirm, type ConfirmRequest } from './project-confirm';

export interface RailActions {
  readonly runs: readonly RunRecord[];
  readonly now: number;
  readonly readyIssues: ReadyIssues;
  // Null when the dashboard can't write, as in LAN mode.
  readonly onAct: ActOnRun | null;
  readonly onResolve: ResolveRuns | null;
}

const plural = (count: number) => (count === 1 ? '1 stale run' : `${count} stale runs`);

const stopRequest = ({ batch, onAct }: { batch: LiveBatch; onAct: ActOnRun }): ConfirmRequest => ({
  question: `Stop batch ${batch.id}?`,
  detail: `Its ${batch.live === 1 ? 'live run stops' : `${batch.live} live runs stop`}, and keeps its branch.`,
  label: 'Stop batch',
  onConfirm: () => onAct({ action: 'stopBatch', id: batch.id, body: {} }),
});

const resolveRequest = ({
  stale,
  onResolve,
}: {
  stale: readonly RunRecord[];
  onResolve: ResolveRuns;
}): ConfirmRequest => ({
  question: `Resolve ${plural(stale.length)}?`,
  detail: (
    <ul className="list-disc pl-5">
      {stale.map((run) => (
        <li key={run.id}>{runTitle(run)}</li>
      ))}
    </ul>
  ),
  label: 'Resolve',
  onConfirm: () =>
    onResolve(
      stale.map((run) => run.id),
      null,
    ),
});

// A project's actions: copy its run command, open its ready issues, stop its batch, resolve stale.
export const ProjectActions = ({
  project,
  actions,
  open,
  onOpenChange,
}: {
  readonly project: { readonly repo: string; readonly label: string };
  readonly actions: RailActions;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) => {
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [copied, setCopied] = useState(false);
  const { onAct, onResolve } = actions;
  const runs = filterByProject(actions.runs, project.repo);
  const batch = liveBatch(runs);
  const stale = staleRuns({ runs, now: actions.now });
  const issues = actions.readyIssues[project.repo] ?? null;
  const copy = (watch: boolean) => () => {
    navigator.clipboard.writeText(runCommand({ repo: project.repo, watch })).then(
      () => {
        setCopied(true);
      },
      () => undefined,
    );
  };
  return (
    <>
      <DropdownMenu open={open} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Actions for ${project.label}`}
            aria-keyshortcuts="."
            className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-muted focus-visible:opacity-100 data-[state=open]:opacity-100"
          >
            <EllipsisIcon className="size-4" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={copy(false)}>Copy run command</DropdownMenuItem>
          <DropdownMenuItem onSelect={copy(true)}>Copy watch command</DropdownMenuItem>
          {issues === null ? null : (
            <DropdownMenuItem asChild>
              <a href={issues} target="_blank" rel="noreferrer">
                Open ready issues
              </a>
            </DropdownMenuItem>
          )}
          {batch === null || onAct === null ? null : (
            <DropdownMenuItem
              onSelect={() => {
                setConfirm(stopRequest({ batch, onAct }));
              }}
            >
              Stop batch
            </DropdownMenuItem>
          )}
          {stale.length === 0 || onResolve === null ? null : (
            <DropdownMenuItem
              onSelect={() => {
                setConfirm(resolveRequest({ stale, onResolve }));
              }}
            >
              {`Resolve ${plural(stale.length)}`}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <span role="status" className="sr-only">
        {copied ? 'Copied' : ''}
      </span>
      <ProjectConfirm
        request={confirm}
        onClose={() => {
          setConfirm(null);
        }}
      />
    </>
  );
};
