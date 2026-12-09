import type { Exec } from '#/exec';
import { LABEL_SPECS } from './constants.ts';
import type { LabelNames, LabelRole } from './types.ts';

// gh refuses a label the repo doesn't have. --force rewrites an existing one with the same values.
export const ensureLabel = async ({
  gh,
  names,
  role,
}: {
  gh: Exec;
  names: LabelNames;
  role: LabelRole;
}): Promise<string> => {
  const spec = LABEL_SPECS.find((candidate) => candidate.role === role);
  if (spec === undefined) {
    throw new Error(`No label for the role ${role}`);
  }
  await gh([
    'label',
    'create',
    names[role],
    '--force',
    '--color',
    spec.color,
    '--description',
    spec.description,
  ]);
  return names[role];
};
