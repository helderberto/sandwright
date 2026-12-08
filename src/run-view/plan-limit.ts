import type { RunRecord } from './types.ts';

const RETRY = 'every 15 minutes';

export const formatClock = (iso: string, timeZone?: string): string =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }).format(
    Date.parse(iso),
  );

export const pausedText = (run: RunRecord, timeZone?: string): string =>
  run.resumesAt === null
    ? `Plan limit reached, tries again ${RETRY}`
    : `Plan limit reached, resumes at ${formatClock(run.resumesAt, timeZone)}`;

// The banner over the runs while the agent's plan limit pauses any. Null when none is paused.
export const planLimitNotice = (runs: readonly RunRecord[], timeZone?: string): string | null => {
  const paused = runs.filter((run) => run.status === 'paused');
  if (paused.length === 0) {
    return null;
  }
  const resumesAt = paused.flatMap((run) => run.resumesAt ?? []).toSorted()[0];
  const count = `${paused.length} ${paused.length === 1 ? 'run' : 'runs'} paused`;
  const when =
    resumesAt === undefined
      ? `trying again ${RETRY}`
      : `resuming at ${formatClock(resumesAt, timeZone)}`;
  return `Claude plan limit reached. ${count}, ${when}`;
};

// The earliest time a paused run resumes, or undefined when none gave one.
export const earliestResume = (runs: readonly RunRecord[]): string | undefined =>
  runs
    .filter((run) => run.status === 'paused')
    .flatMap((run) => run.resumesAt ?? [])
    .toSorted()[0];

// The control rail's plan line. Null when no run is paused.
export const planStatus = (runs: readonly RunRecord[], timeZone?: string): string | null => {
  if (!runs.some((run) => run.status === 'paused')) {
    return null;
  }
  const resumesAt = earliestResume(runs);
  return resumesAt === undefined
    ? `Plan limit · retrying ${RETRY}`
    : `Plan limit · resumes ${formatClock(resumesAt, timeZone)}`;
};
