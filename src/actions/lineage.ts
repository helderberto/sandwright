import { RUN_ID_PATTERN } from '#/run-state';
import type { LineageKind, RunLineage } from '#/shared';
import { LINEAGE_ENV } from './constants.ts';

const isKind = (value: string): value is LineageKind => value === 'retry' || value === 'continue';

export const lineageEnv = (lineage: RunLineage) => ({
  [LINEAGE_ENV]: `${lineage.kind}:${lineage.runId}`,
});

export const lineageFromEnv = (
  env: Readonly<Record<string, string | undefined>>,
): RunLineage | null => {
  const [kind = '', runId = ''] = (env[LINEAGE_ENV] ?? '').split(':');
  return isKind(kind) && RUN_ID_PATTERN.test(runId) ? { kind, runId } : null;
};
