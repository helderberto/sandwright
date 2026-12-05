import type { Exec } from '#/issues';
import type { CleanPlan, CleanResult } from './types.ts';

interface Step<T> {
  readonly item: T;
  readonly error: string | null;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const attempt = async ({ git, args }: { git: Exec; args: readonly string[] }) =>
  git(args).then(
    () => null,
    (error: unknown) => messageOf(error),
  );

// One at a time: git locks its worktree list while it changes it.
const inOrder = <T>(
  items: readonly T[],
  run: (item: T) => Promise<string | null>,
): Promise<readonly Step<T>[]> =>
  items.reduce<Promise<readonly Step<T>[]>>(
    async (done, item) => [...(await done), { item, error: await run(item) }],
    Promise.resolve([]),
  );

const passed = <T>(steps: readonly Step<T>[]) =>
  steps.flatMap(({ item, error }) => (error === null ? [item] : []));

const failures = <T>(steps: readonly Step<T>[]) =>
  steps.flatMap(({ error }) => (error === null ? [] : [error]));

// Carries out a plan, going on past a failed step. The result holds only what was done.
export const applyClean = async ({
  plan,
  git,
}: {
  plan: CleanPlan;
  git: Exec;
}): Promise<CleanResult> => {
  const removed = await inOrder(plan.removeWorktrees, ({ worktree, force }) =>
    attempt({
      git,
      args: ['worktree', 'remove', ...(force ? ['--force'] : []), worktree.path],
    }),
  );
  const pruneError = await attempt({ git, args: ['worktree', 'prune'] });
  const deleted = await inOrder(plan.branches?.delete ?? [], ({ name }) =>
    attempt({ git, args: ['branch', '-d', name] }),
  );
  return {
    plan: {
      ...plan,
      removeWorktrees: passed(removed),
      pruneWorktrees: pruneError === null ? plan.pruneWorktrees : [],
      branches: plan.branches === null ? null : { ...plan.branches, delete: passed(deleted) },
    },
    applied: true,
    errors: [
      ...failures(removed),
      ...(pruneError === null ? [] : [pruneError]),
      ...failures(deleted),
    ],
  };
};
