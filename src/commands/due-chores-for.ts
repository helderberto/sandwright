import { dueChores, nextChore, type Chore } from '#/chores';
import type { Exec } from '#/exec';
import { fetchChoreBranches } from '#/issues';
import type { RunRecord } from '#/shared';

export const dueChoresFor = async ({
  chores,
  repo,
  label,
  tools,
  now,
}: {
  chores: readonly Chore[];
  repo: string;
  label: string;
  tools: { gh: Exec; records: () => Promise<readonly RunRecord[]> };
  now: Date;
}) =>
  chores.length === 0
    ? []
    : dueChores({
        chores,
        repo,
        records: await tools.records(),
        open: await fetchChoreBranches({ gh: tools.gh, label }),
        now,
      });

export const nextChoreFor = async ({
  chores,
  repo,
  label,
  tools,
  now,
}: {
  chores: readonly Chore[];
  repo: string;
  label: string;
  tools: { gh: Exec; records: () => Promise<readonly RunRecord[]> };
  now: Date;
}) =>
  chores.length === 0
    ? undefined
    : nextChore({
        chores,
        repo,
        records: await tools.records(),
        open: await fetchChoreBranches({ gh: tools.gh, label }),
        now,
      });
