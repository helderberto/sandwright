import { RUN_ORIGINS, type RunOrigin } from '#/shared';

import type { RunRecord } from './types';

const LABELS: Readonly<Record<RunOrigin, string>> = {
  issue: 'Issue',
  brief: 'Brief',
  pr: 'PR',
  watch: 'Watch',
  retry: 'Retry',
  continue: 'Continue',
  resume: 'Resume',
};

export const originLabel = (origin: RunOrigin): string => LABELS[origin];

export const isRunOrigin = (value: string): value is RunOrigin =>
  RUN_ORIGINS.some((origin) => origin === value);

export const filterByOrigin = (
  runs: readonly RunRecord[],
  origin: RunOrigin | null,
): readonly RunRecord[] => (origin === null ? runs : runs.filter((run) => run.origin === origin));
