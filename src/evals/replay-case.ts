import type { RunRecord } from '#/shared';
import { recordOutcome } from './record-outcome.ts';
import type { EvalCase, EvalOutcome } from './types.ts';

// Everything a replay touches outside itself, so the sequence can be tested against fakes.
export interface ReplayDeps {
  // A detached worktree of the repo at the sha: its path.
  readonly addWorktree: (input: { sha: string; name: string }) => Promise<string>;
  readonly removeWorktree: (path: string) => Promise<void>;
  // Saves the brief's text: its path.
  readonly writeBrief: (input: { name: string; text: string }) => Promise<string>;
  // sandwright run <brief> --no-merge in the worktree, to the end.
  readonly runBrief: (input: { worktree: string; brief: string }) => Promise<void>;
  // The newest run record of that worktree.
  readonly readRecord: (worktree: string) => Promise<RunRecord | null>;
}

const NO_RUN: EvalOutcome = {
  checksPassed: false,
  verdict: null,
  reworkPasses: 0,
  costUsd: null,
  durationMs: null,
};

export const replayCase = async ({
  case: frozen,
  trial,
  deps,
}: {
  case: EvalCase;
  trial: number;
  deps: ReplayDeps;
}): Promise<EvalOutcome> => {
  const name = `eval-${frozen.issue.number}-${trial}`;
  const worktree = await deps.addWorktree({ sha: frozen.base.sha, name });
  try {
    const brief = await deps.writeBrief({
      name,
      text: `# ${frozen.issue.title}\n\n${frozen.issue.body}\n`,
    });
    await deps.runBrief({ worktree, brief });
    const record = await deps.readRecord(worktree);
    return record === null ? NO_RUN : recordOutcome(record);
  } finally {
    await deps.removeWorktree(worktree);
  }
};
