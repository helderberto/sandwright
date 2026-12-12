import { NotStartedError } from '#/shared';
import type { RunReport } from '#/summary';
import type { Notice } from './types.ts';

const KINDS = [
  { kind: 'merged', label: () => 'merged' },
  { kind: 'open', label: () => 'open' },
  { kind: 'done', label: () => 'done' },
  { kind: 'needsYou', label: (count: number) => (count === 1 ? 'needs you' : 'need you') },
  { kind: 'notStarted', label: () => 'not started' },
] as const;

type Kind = (typeof KINDS)[number]['kind'];

const kindOf = ({ outcome, pr, merge }: RunReport): Kind => {
  if (outcome instanceof NotStartedError) {
    return 'notStarted';
  }
  if (typeof merge === 'string' && merge.startsWith('merged')) {
    return 'merged';
  }
  if (
    outcome instanceof Error ||
    !outcome.completed ||
    pr instanceof Error ||
    merge instanceof Error
  ) {
    return 'needsYou';
  }
  return pr === undefined ? 'done' : 'open';
};

// What a batch's notification says: its project, then how many runs ended each way.
export const batchNotice = ({
  project,
  reports,
}: {
  project: string;
  reports: readonly RunReport[];
}): Notice => {
  const kinds = reports.map(kindOf);
  const counts = KINDS.map(({ kind, label }) => {
    const count = kinds.filter((each) => each === kind).length;
    return count === 0 ? null : `${count} ${label(count)}`;
  }).filter((part) => part !== null);
  return {
    title: `sandwright · ${project}`,
    body: counts.length === 0 ? 'no runs' : counts.join(' · '),
  };
};
