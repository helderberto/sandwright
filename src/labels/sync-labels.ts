import type { Exec } from '#/exec';
import type { ExtraLabel } from '#/shared';
import { LIST_LIMIT } from './constants.ts';
import { planLabels } from './plan-labels.ts';
import type { LabelNames } from './types.ts';

export const listLabelNames = async (gh: Exec): Promise<readonly string[]> => {
  const raw: readonly { readonly name: string }[] = JSON.parse(
    await gh(['label', 'list', '--limit', LIST_LIMIT, '--json', 'name']),
  );
  return raw.map(({ name }) => name);
};

// Creates the missing labels and updates the rest, in the repo gh runs in. Returns a line per label.
export const syncLabels = async ({
  gh,
  names,
  extra,
  dryRun,
}: {
  gh: Exec;
  names: LabelNames;
  extra: readonly ExtraLabel[];
  dryRun: boolean;
}): Promise<readonly string[]> => {
  const steps = planLabels({ names, extra, existing: await listLabelNames(gh) });
  if (dryRun) {
    return steps.map(
      ({ kind, name }) => `would ${kind === 'create' ? 'create' : 'update'}  ${name}`,
    );
  }
  await Promise.all(steps.map(({ args }) => gh(args)));
  return steps.map(({ kind, name }) => `${kind === 'create' ? 'created' : 'updated'}  ${name}`);
};
