import { join } from 'node:path';
import { briefName } from '#/job';
import type { RunRecord } from '#/shared';
import { nextOccurrence, previousOccurrence } from './cron.ts';
import type { Chore, NextChore } from './types.ts';

interface Input {
  readonly chores: readonly Chore[];
  readonly repo: string;
  readonly records: readonly RunRecord[];
  // The branch prefix of the project's runs, which a chore's branch starts with.
  readonly branchPrefix: string;
  // Branch names of the open pull requests with the chore label.
  readonly open: readonly string[];
  // Chores a watch tried, even when no run record came of it.
  readonly attempts?: readonly { readonly brief: string; readonly at: Date }[];
  readonly now: Date;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A chore's branch is the branch prefix, its name and the minute it started.
export const choreOpen = ({
  brief,
  prefix,
  open,
}: {
  brief: string;
  prefix: string;
  open: readonly string[];
}) => {
  const pattern = new RegExp(
    `^${escape(prefix)}${escape(briefName(brief))}-\\d{8}-\\d{4}(-retry)?$`,
  );
  return open.some((branch) => pattern.test(branch));
};

const startedSince = ({
  chore,
  repo,
  records,
  attempts,
  since,
}: {
  chore: Chore;
  repo: string;
  records: readonly RunRecord[];
  attempts: NonNullable<Input['attempts']>;
  since: Date;
}) =>
  records.some(
    (record) =>
      record.repo === repo &&
      record.brief === join(repo, chore.brief) &&
      new Date(record.queuedAt) >= since,
  ) || attempts.some(({ brief, at }) => brief === chore.brief && at >= since);

const isDue = ({ chore, input }: { chore: Chore; input: Input }) =>
  !choreOpen({ brief: chore.brief, prefix: input.branchPrefix, open: input.open }) &&
  !startedSince({
    chore,
    repo: input.repo,
    records: input.records,
    attempts: input.attempts ?? [],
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
