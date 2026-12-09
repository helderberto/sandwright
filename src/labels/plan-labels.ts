import type { ExtraLabel } from '#/shared';
import { LABEL_SPECS } from './constants.ts';
import type { LabelNames } from './types.ts';

export interface LabelStep {
  readonly kind: 'create' | 'edit';
  readonly name: string;
  readonly args: readonly string[];
}

// One step per role that is a label, then one per extra label. Existing labels are edited, never deleted.
export const planLabels = ({
  names,
  existing,
  extra,
}: {
  names: LabelNames;
  existing: readonly string[];
  extra: readonly ExtraLabel[];
}): readonly LabelStep[] =>
  [
    ...LABEL_SPECS.filter(({ role }) => role !== 'area').map(({ role, color, description }) => ({
      name: names[role],
      color,
      description,
    })),
    ...extra,
  ].map(({ name, color, description }) => {
    const kind = existing.includes(name) ? 'edit' : 'create';
    return {
      kind,
      name,
      args: ['label', kind, name, '--color', color, '--description', description],
    };
  });
