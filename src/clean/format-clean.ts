import { BRANCH_KEPT, BRANCH_PREFIX, WORKTREE_KEPT, WORKTREES_DIR } from './constants.ts';
import type {
  BranchKept,
  CleanPlan,
  CleanResult,
  KeptBranch,
  KeptWorktree,
  WorktreeKept,
} from './types.ts';

const INDENT = '  ';

const plural = ({
  count,
  word,
  many = `${word}s`,
}: {
  count: number;
  word: string;
  many?: string;
}) => `${count} ${count === 1 ? word : many}`;

const files = (count: number) => plural({ count, word: 'file' });

const WORKTREE_REASONS: Readonly<Record<WorktreeKept, (kept: KeptWorktree) => string>> = {
  [WORKTREE_KEPT.dirty]: ({ worktree }) =>
    `has uncommitted changes (${files(worktree.dirtyFiles)}), --force removes it`,
  [WORKTREE_KEPT.live]: () => 'used by a running run',
  [WORKTREE_KEPT.locked]: () => 'locked, git worktree unlock it first',
  [WORKTREE_KEPT.unregistered]: () =>
    "not a git worktree, delete the folder yourself if it's yours to delete",
};

const WORKTREE_GROUPS: Readonly<Record<WorktreeKept, string>> = {
  [WORKTREE_KEPT.dirty]: 'with uncommitted changes',
  [WORKTREE_KEPT.live]: 'used by a running run',
  [WORKTREE_KEPT.locked]: 'locked',
  [WORKTREE_KEPT.unregistered]: 'not a git worktree',
};

const branchReason = ({ kept, defaultBranch }: { kept: KeptBranch; defaultBranch: string }) => {
  const reasons: Readonly<Record<BranchKept, string>> = {
    [BRANCH_KEPT.unmerged]: `not merged (${plural({ count: kept.branch.ahead, word: 'commit' })} ahead)`,
    [BRANCH_KEPT.checkedOut]: 'checked out in a worktree',
    [BRANCH_KEPT.live]: 'used by a running run',
    [BRANCH_KEPT.current]: 'the current branch',
    [BRANCH_KEPT.notInHead]: `merged into ${defaultBranch} but not into the current branch, which git branch -d needs`,
  };
  return reasons[kept.reason];
};

const branchGroup = ({ reason, defaultBranch }: { reason: BranchKept; defaultBranch: string }) => {
  if (reason === BRANCH_KEPT.unmerged) {
    return 'not merged';
  }
  return reason === BRANCH_KEPT.notInHead ? `merged only into ${defaultBranch}` : 'in use';
};

const table = (rows: readonly (readonly [string, string])[]) => {
  const width = Math.max(...rows.map(([name]) => name.length));
  return rows.map(([name, status]) => `${INDENT}${name.padEnd(width)}  ${status}`);
};

const worktreeLines = ({ plan, applied }: { plan: CleanPlan; applied: boolean }) => {
  const rows = [
    ...plan.removeWorktrees.map(({ worktree, force }) => {
      const verb = applied ? 'removed' : 'would remove';
      const status = force
        ? `${verb}, with its uncommitted changes (${files(worktree.dirtyFiles)})`
        : verb;
      return [worktree.name, status] as const;
    }),
    ...plan.pruneWorktrees.map(
      ({ name }) =>
        [
          name,
          applied ? 'pruned: its folder was gone' : 'would prune: its folder is gone',
        ] as const,
    ),
    ...plan.keptWorktrees.map(
      (kept) => [kept.worktree.name, `kept: ${WORKTREE_REASONS[kept.reason](kept)}`] as const,
    ),
  ];
  return rows.length === 0
    ? [`No worktrees in ${WORKTREES_DIR}/.`]
    : [`Worktrees in ${WORKTREES_DIR}/:`, ...table(rows)];
};

const branchLines = ({
  branches,
  applied,
}: {
  branches: NonNullable<CleanPlan['branches']>;
  applied: boolean;
}) => {
  const rows = [
    ...branches.delete.map(({ name }) => [name, applied ? 'deleted' : 'would delete'] as const),
    ...branches.kept.map(
      (kept) =>
        [
          kept.branch.name,
          `kept: ${branchReason({ kept, defaultBranch: branches.defaultBranch })}`,
        ] as const,
    ),
  ];
  return rows.length === 0
    ? [`No ${BRANCH_PREFIX} branches.`]
    : [`${BRANCH_PREFIX} branches, against ${branches.defaultBranch}:`, ...table(rows)];
};

// Counts per group, in first-seen order, without the empty ones.
const groupCounts = (labels: readonly string[]) =>
  [...new Set(labels)].map((label) => ({
    label,
    count: labels.filter((entry) => entry === label).length,
  }));

const listed = (items: readonly string[]) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

const keptPart = ({ verb, labels }: { verb: string; labels: readonly string[] }) =>
  labels.length === 0
    ? []
    : [`${verb} ${listed(groupCounts(labels).map(({ label, count }) => `${count} ${label}`))}`];

const summary = ({ plan, applied }: { plan: CleanPlan; applied: boolean }) => {
  const verb = (base: string, past: string) => (applied ? past : base);
  const removed = plan.removeWorktrees.length;
  const pruned = plan.pruneWorktrees.length;
  const branches = plan.branches;
  const parts = [
    ...(removed === 0 && plan.keptWorktrees.length === 0
      ? []
      : [`${verb('remove', 'removed')} ${plural({ count: removed, word: 'worktree' })}`]),
    ...keptPart({
      verb: verb('keep', 'kept'),
      labels: plan.keptWorktrees.map(({ reason }) => WORKTREE_GROUPS[reason]),
    }),
    ...(pruned === 0
      ? []
      : [`${verb('prune', 'pruned')} ${plural({ count: pruned, word: 'stale worktree' })}`]),
    ...(branches === null || (branches.delete.length === 0 && branches.kept.length === 0)
      ? []
      : [
          `${verb('delete', 'deleted')} ${plural({ count: branches.delete.length, word: 'merged branch', many: 'merged branches' })}`,
          ...keptPart({
            verb: verb('keep', 'kept'),
            labels: branches.kept.map(({ reason }) =>
              branchGroup({ reason, defaultBranch: branches.defaultBranch }),
            ),
          }),
        ]),
  ];
  if (parts.length === 0) {
    return 'Nothing to clean.';
  }
  const sentence = parts.join(', ');
  return applied
    ? `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`
    : `Would ${sentence}.`;
};

const hasActions = (plan: CleanPlan) =>
  plan.removeWorktrees.length + plan.pruneWorktrees.length + (plan.branches?.delete.length ?? 0) >
  0;

export const formatClean = ({ plan, applied, errors }: CleanResult) => {
  const failed =
    errors.length === 0 ? '' : ` ${plural({ count: errors.length, word: 'git command' })} failed.`;
  return [
    ...worktreeLines({ plan, applied }),
    ...(plan.branches === null ? [] : ['', ...branchLines({ branches: plan.branches, applied })]),
    ...(errors.length === 0 ? [] : ['', ...errors.map((error) => `Error: ${error}`)]),
    '',
    `${summary({ plan, applied })}${failed}`,
    ...(!applied && hasActions(plan) ? ['Nothing changed. Run again with --yes to do it.'] : []),
  ].join('\n');
};
