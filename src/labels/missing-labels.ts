import { planLabels } from './plan-labels.ts';
import type { LabelNames } from './types.ts';

export const missingLabels = ({
  names,
  existing,
}: {
  names: LabelNames;
  existing: readonly string[];
}): readonly string[] =>
  planLabels({ names, existing, extra: [] })
    .filter(({ kind }) => kind === 'create')
    .map(({ name }) => name);
