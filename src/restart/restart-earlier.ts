import { earlierFrom } from '#/run-state';
import type { Earlier, RunRecord } from '#/shared';
import type { StalePull } from '#/catch-up';

// What the fresh run learns of the closed pull request: the old note, and where its diff is.
export const restartEarlier = ({
  record,
  stale,
}: {
  record: RunRecord | null;
  stale: StalePull;
}): Earlier => {
  const earlier = earlierFrom(record) ?? { note: '', ended: null, failedCheck: null, error: null };
  const branch = record?.branch ?? `the branch of pull request #${stale.pull}`;
  const pointer = `Pull request #${stale.pull} was closed because it couldn't catch up with ${stale.base} (${stale.reason}). Its branch is kept: git diff ${stale.base}...${branch}`;
  return { ...earlier, note: [earlier.note, pointer].filter((part) => part !== '').join('\n\n') };
};
