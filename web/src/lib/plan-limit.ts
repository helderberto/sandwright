import type { RunRecord } from './types';

const RETRY = 'every 15 minutes';

const clock = (iso: string, timeZone?: string): string =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }).format(
    Date.parse(iso),
  );

export const pausedText = (run: RunRecord, timeZone?: string): string =>
  run.resumesAt === null
    ? `Plan limit reached, tries again ${RETRY}`
    : `Plan limit reached, resumes at ${clock(run.resumesAt, timeZone)}`;

// The banner over the runs while the agent's plan limit pauses any. Null when none is paused.
export const planLimitNotice = (runs: readonly RunRecord[], timeZone?: string): string | null => {
  const paused = runs.filter((run) => run.status === 'paused');
  if (paused.length === 0) {
    return null;
  }
  const resumesAt = paused.flatMap((run) => run.resumesAt ?? []).toSorted()[0];
  const count = `${paused.length} ${paused.length === 1 ? 'run' : 'runs'} paused`;
  const when =
    resumesAt === undefined ? `trying again ${RETRY}` : `resuming at ${clock(resumesAt, timeZone)}`;
  return `Claude plan limit reached. ${count}, ${when}`;
};
