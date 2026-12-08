import { formatDuration } from '#/run-view';
import type { RunDefaults } from './types';

export interface DefaultLine {
  readonly label: string;
  readonly value: string;
}

const yesNo = (on: boolean): string => (on ? 'yes' : 'no');

const LINES: readonly {
  readonly key: keyof RunDefaults;
  readonly label: string;
  readonly show: (defaults: Partial<RunDefaults>) => string;
}[] = [
  { key: 'parallel', label: 'Parallel', show: (d) => String(d.parallel) },
  {
    key: 'budgetMs',
    label: 'Budget',
    show: (d) =>
      d.budgetMs === null || d.budgetMs === undefined ? 'none' : formatDuration(d.budgetMs),
  },
  { key: 'maxIterations', label: 'Iterations', show: (d) => String(d.maxIterations) },
  { key: 'model', label: 'Model', show: (d) => d.model ?? '' },
  { key: 'merge', label: 'Merge', show: (d) => yesNo(d.merge === true) },
  { key: 'review', label: 'Review', show: (d) => yesNo(d.review === true) },
  { key: 'reviewModel', label: 'Reviewer model', show: (d) => d.reviewModel ?? 'the run’s own' },
  { key: 'sandbox', label: 'Sandbox', show: (d) => d.sandbox ?? '' },
];

// The defaults a config sets, as label and value, leaving out what it doesn't set.
export const describeDefaults = (defaults: Partial<RunDefaults>): readonly DefaultLine[] =>
  LINES.filter(({ key }) => key in defaults).map(({ label, show }) => ({
    label,
    value: show(defaults),
  }));
