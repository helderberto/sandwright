import { LABEL_SPECS } from './constants.ts';
import type { LabelNames } from './types.ts';

export interface LabelStep {
  readonly kind: 'create' | 'edit';
  readonly name: string;
  readonly args: readonly string[];
}

// One step per role that is a label. Existing labels are edited, never deleted.
export const planLabels = ({
  names,
  existing,
}: {
  names: LabelNames;
  existing: readonly string[];
}): readonly LabelStep[] =>
  LABEL_SPECS.filter(({ role }) => role !== 'area').map(({ role, color, description }) => {
    const name = names[role];
    const kind = existing.includes(name) ? 'edit' : 'create';
    return {
      kind,
      name,
      args: ['label', kind, name, '--color', color, '--description', description],
    };
  });
