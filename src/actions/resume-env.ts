import type { RunResume } from '#/shared';
import { RESUME_ENV } from './constants.ts';

export const resumeEnv = (resume: RunResume) => ({
  [RESUME_ENV]: `${resume.count}:${resume.gapMs}`,
});

export const resumeFromEnv = (
  env: Readonly<Record<string, string | undefined>>,
): RunResume | null => {
  const [count = Number.NaN, gapMs = Number.NaN] = (env[RESUME_ENV] ?? '').split(':').map(Number);
  return Number.isInteger(count) && count >= 1 && Number.isInteger(gapMs) && gapMs >= 0
    ? { count, gapMs }
    : null;
};
