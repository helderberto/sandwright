import type { RunRecord } from './types';

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

// What the run's branch holds, in one line: enough to judge it without opening it.
export const workSummary = ({
  commits,
  diff,
}: Pick<RunRecord, 'commits' | 'diff'>): string | null => {
  const parts = [
    ...((commits ?? 0) > 0 ? [plural(commits ?? 0, 'commit')] : []),
    ...(diff === null
      ? []
      : [
          plural(diff.files.length, 'file'),
          `+${diff.added} −${diff.removed}`,
          ...(diff.compareUrl === null ? ['not pushed'] : []),
        ]),
  ];
  return parts.length === 0 ? null : parts.join(' · ');
};
