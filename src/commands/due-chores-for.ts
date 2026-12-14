import { dueChores, nextChore, type Chore } from '#/chores';
import type { Exec } from '#/exec';
import { fetchChoreBranches } from '#/issues';
import type { RunRecord } from '#/shared';

export const dueChoresFor = async ({
  chores,
  repo,
  label,
  branchPrefix,
  attempts = [],
  tools,
  now,
}: {
  chores: readonly Chore[];
  repo: string;
  label: string;
  branchPrefix: string;
  attempts?: readonly { brief: string; at: Date }[];
  tools: { gh: Exec; records: () => Promise<readonly RunRecord[]> };
  now: Date;
}) =>
  chores.length === 0
    ? []
    : dueChores({
        chores,
        repo,
        branchPrefix,
        attempts,
        records: await tools.records(),
        open: await fetchChoreBranches({ gh: tools.gh, label }),
        now,
      });

export const nextChoreFor = async ({
  chores,
  repo,
  label,
  branchPrefix,
  tools,
  now,
}: {
  chores: readonly Chore[];
  repo: string;
  label: string;
  branchPrefix: string;
  tools: { gh: Exec; records: () => Promise<readonly RunRecord[]> };
  now: Date;
}) =>
  chores.length === 0
    ? undefined
    : nextChore({
        chores,
        repo,
        branchPrefix,
        records: await tools.records(),
        open: await fetchChoreBranches({ gh: tools.gh, label }),
        now,
      });
