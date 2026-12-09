import type { LabelNames } from '#/labels';
import type { StalePull } from '#/catch-up';
import type { Exec } from '#/exec';
import { fetchPull } from '#/issues';
import type { Earlier, RunRecord } from '#/shared';
import { closeStuckPull } from './close-stuck-pull.ts';
import { REASON_PREFIX, RESTART_MARKER } from './constants.ts';
import { isSandwrightPull } from './is-sandwright-pull.ts';
import { markHitl } from './mark-hitl.ts';
import { restartEarlier } from './restart-earlier.ts';

export interface RestartDeps {
  readonly gh: Exec;
  readonly labels: LabelNames;
  readonly records: () => Promise<readonly RunRecord[]>;
  // Runs the issue again on a new branch from the default branch.
  readonly runFresh: (input: {
    issue: number;
    earlier: Earlier;
  }) => Promise<{ readonly ok: boolean; readonly reason: string }>;
}

// The reason an earlier restart of the issue gave, or null when it was never restarted.
const earlierReason = async ({ gh, issue }: { gh: Exec; issue: number }) => {
  const me = (await gh(['api', 'user', '--jq', '.login'])).trim();
  const { comments }: { comments: readonly { body: string; author: { login: string } | null }[] } =
    JSON.parse(await gh(['issue', 'view', String(issue), '--json', 'comments']));
  const body = comments.find(
    (comment) => comment.author?.login === me && comment.body.includes(RESTART_MARKER),
  )?.body;
  if (body === undefined) {
    return null;
  }
  return (
    body
      .split('\n')
      .find((line) => line.startsWith(REASON_PREFIX))
      ?.slice(REASON_PREFIX.length) ?? 'unknown'
  );
};

// A catch-up ran out of attempts. sandwright's own pull request closes and the issue starts over,
// once. A person's pull request stays, and so does one on an issue that was already restarted.
export const restartStuck = async ({
  stale,
  deps,
}: {
  stale: StalePull;
  deps: RestartDeps;
}): Promise<'kept' | 'restarted' | 'escalated'> => {
  const { gh, labels } = deps;
  const [issue] = stale.issues;
  const pull = await fetchPull({ gh, number: stale.pull });
  const records = await deps.records();
  if (issue === undefined || !isSandwrightPull({ branch: pull.branch, records })) {
    return 'kept';
  }
  const first = await earlierReason({ gh, issue });
  if (first !== null) {
    await markHitl({ gh, issue, reasons: [first, stale.reason], labels });
    return 'escalated';
  }
  await closeStuckPull({ gh, number: stale.pull, reason: stale.reason });
  await gh([
    'issue',
    'comment',
    String(issue),
    '--body',
    `${RESTART_MARKER}\nPull request #${stale.pull} was closed and this issue runs again from the current ${stale.base}.\n${REASON_PREFIX}${stale.reason}`,
  ]);
  const record =
    records
      .filter((candidate) => candidate.branch === pull.branch)
      .toSorted((a, b) => b.queuedAt.localeCompare(a.queuedAt))[0] ?? null;
  const fresh = await deps.runFresh({ issue, earlier: restartEarlier({ record, stale }) });
  if (fresh.ok) {
    return 'restarted';
  }
  await markHitl({ gh, issue, reasons: [stale.reason, fresh.reason], labels });
  return 'escalated';
};
