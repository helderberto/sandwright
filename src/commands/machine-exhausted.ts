import type { SaveRecord } from '#/run-state';
import { stopKind, type RunRecord } from '#/shared';

// The watch gave up on an issue that keeps stopping on the machine. Its latest machine stop gets
// the reason in front of its error, so it reads as a stop for a person.
export const markMachineExhausted = async ({
  records,
  save,
  repo,
  issue,
  reason,
}: {
  records: () => Promise<readonly RunRecord[]>;
  save: SaveRecord;
  repo: string;
  issue: number;
  reason: string;
}) => {
  const [latest] = (await records())
    .filter((record) => record.repo === repo && record.issue?.number === issue)
    .toSorted((a, b) => b.queuedAt.localeCompare(a.queuedAt));
  if (latest !== undefined && stopKind(latest) === 'machine') {
    await save({ ...latest, error: `${reason}${latest.error ?? ''}` });
  }
};
