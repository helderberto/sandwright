import { join } from 'node:path';
import { briefName } from '#/job';
import type { RunRecord } from '#/shared';
import { nextOccurrence, previousOccurrence } from './cron.ts';
import type { Chore, NextChore } from './types.ts';

interface Input {
  readonly chores: readonly Chore[];
  readonly repo: string;
  readonly records: readonly RunRecord[];
  // Branch names of the open pull requests with the chore label.
  readonly open: readonly string[];
  readonly now: Date;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A chore's branch ends in its name and the minute it started, after the branch prefix.
export const choreOpen = ({ brief, open }: { brief: string; open: readonly string[] }) => {
  const pattern = new RegExp(`(^|[/_-])${escape(briefName(brief))}-\\d{8}-\\d{4}(-retry)?$`);
  return open.some((branch) => pattern.test(branch));
};

const startedSince = ({
  chore,
  repo,
  records,
  since,
}: {
  chore: Chore;
  repo: string;
  records: readonly RunRecord[];
  since: Date;
}) =>
  records.some(
    (record) =>
      record.repo === repo &&
      record.brief === join(repo, chore.brief) &&
      new Date(record.queuedAt) >= since,
  );

const isDue = ({ chore, input }: { chore: Chore; input: Input }) =>
  !choreOpen({ brief: chore.brief, open: input.open }) &&
  !startedSince({
    chore,
    repo: input.repo,
    records: input.records,
    since: previousOccurrence({ every: chore.every, now: input.now }),
  });

// The chores that haven't started in their current period and have no open pull request.
export const dueChores = (input: Input): readonly Chore[] =>
  input.chores.filter((chore) => isDue({ chore, input }));

// The one the project runs next: a chore due now, else the earliest coming occurrence.
export const nextChore = (input: Input): NextChore | undefined => {
  const entries = input.chores.map(({ brief, every }) => ({
    brief,
    at: (isDue({ chore: { brief, every }, input })
      ? previousOccurrence({ every, now: input.now })
      : nextOccurrence({ every, now: input.now })
    ).toISOString(),
  }));
  return entries.toSorted((a, b) => a.at.localeCompare(b.at))[0];
};
