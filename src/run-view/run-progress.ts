import type { RunPhase, RunRecord } from './types.ts';

const MINUTE = 60_000;
const QUIET_AFTER_MS = 5 * MINUTE;
// Matches the runner's idle limit: an agent quiet this long fails its run.
const IDLE_LIMIT_MS = 30 * MINUTE;

export const PHASE_LABELS: Readonly<Record<RunPhase, string>> = {
  setup: 'Setting up',
  working: 'Working',
  checking: 'Checking',
  reviewing: 'Reviewing',
  waiting: 'Waiting',
};

const passText = (run: RunRecord) =>
  run.currentPass === null ? null : `pass ${run.currentPass} of ${run.maxIterations}`;

// What the phase is on: the pass while working, the check while checking, the round while reviewing.
export const phaseDetail = (run: RunRecord): string | null => {
  if (run.phase === 'checking' || run.phase === 'waiting') {
    return run.phaseDetail;
  }
  if (run.phase === 'reviewing') {
    return `round ${run.reviews.length + 1}`;
  }
  return run.phase === 'setup' ? null : passText(run);
};

// Only an agent at work can go quiet: setup and checks print nothing while they run.
export const quietFor = ({
  run,
  now,
}: {
  run: RunRecord;
  now: number;
}): { readonly text: string; readonly warning: boolean } | null => {
  if (run.status !== 'running' || run.phase !== 'working' || run.lastActivityAt === null) {
    return null;
  }
  const quiet = now - Date.parse(run.lastActivityAt);
  if (quiet < QUIET_AFTER_MS) {
    return null;
  }
  const text = `quiet for ${Math.floor(quiet / MINUTE)}m`;
  const warning = quiet >= IDLE_LIMIT_MS / 2;
  return warning
    ? { text: `${text}, fails at ${IDLE_LIMIT_MS / MINUTE}m`, warning }
    : { text, warning };
};

export const waitText = (run: RunRecord): string | null => {
  if (run.status !== 'queued' || run.waitingFor === null) {
    return null;
  }
  const wait = run.waitingFor;
  if (wait.reason === 'area') {
    return `waits for area:${wait.area} (#${wait.holder})`;
  }
  if (wait.reason === 'pull') {
    return `waits for area:${wait.area} (PR #${wait.pull})`;
  }
  if (wait.reason === 'preflight') {
    return 'checking the base branch first';
  }
  return wait.reason === 'parallel'
    ? `waiting for a slot (${wait.limit} of ${wait.limit} running in this batch)`
    : `waiting for the machine cap (${wait.limit} of ${wait.limit} agents)`;
};
