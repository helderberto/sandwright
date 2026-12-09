import { RUN_PHASE, type RunPhase, type RunPhaseEntry } from '#/shared';

const PHASES: readonly unknown[] = Object.values(RUN_PHASE);

export const isPhase = (value: unknown): value is RunPhase => PHASES.includes(value);

const isPhaseEntry = (value: unknown): value is RunPhaseEntry =>
  typeof value === 'object' &&
  value !== null &&
  'phase' in value &&
  'since' in value &&
  isPhase(value.phase) &&
  typeof value.since === 'string';

// All or none, like the passes: a list with one bad entry can't say which is which.
export const parseTimeline = (value: unknown): readonly RunPhaseEntry[] =>
  Array.isArray(value) && value.every(isPhaseEntry)
    ? value.map((entry: RunPhaseEntry) => ({ phase: entry.phase, since: entry.since }))
    : [];
