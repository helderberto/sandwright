import { formatRelative } from './format';
import { earliestResume, formatClock } from './plan-limit';
import { isActive, needsAttention, summarize } from './runs';
import { causeKey } from './same-cause';
import type { RunPhase, RunRecord } from './types';

export type ProjectState = 'attention' | 'running' | 'queued' | 'paused' | 'watching' | 'idle';

export type Outcome = 'merged' | 'done' | 'attention' | 'stopped';

export const OUTCOME_LABELS: Readonly<Record<Outcome, string>> = {
  merged: 'merged',
  done: 'done',
  attention: 'needs attention',
  stopped: 'stopped',
};

export interface RunOutcome {
  readonly runId: string;
  readonly outcome: Outcome;
}

export interface CardContext {
  readonly now: number;
  // The project's live watch, or null when none watches it.
  readonly watch: { readonly nextCheckAt: string | null } | null;
  readonly timeZone?: string;
}

export interface Card {
  readonly state: ProjectState;
  readonly line: string;
}

const STRIP_SIZE = 12;
const MINUTE = 60_000;
const PHASES: readonly RunPhase[] = ['setup', 'working', 'checking', 'reviewing'];

const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

const isMerged = (run: RunRecord): boolean => run.status === 'done' && run.batch?.merge === true;

const outcomeOf = (run: RunRecord): Outcome => {
  if (isMerged(run)) {
    return 'merged';
  }
  if (run.status === 'done' || run.status === 'stopped') {
    return run.status;
  }
  return 'attention';
};

const finishedNewestFirst = (runs: readonly RunRecord[]): readonly RunRecord[] =>
  runs
    .filter((run) => !isActive(run.status) && run.finishedAt !== null)
    .toSorted((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''));

// The last finished runs, oldest first, so the newest sits at the end of the strip.
export const outcomeStrip = (runs: readonly RunRecord[]): readonly RunOutcome[] =>
  finishedNewestFirst(runs)
    .slice(0, STRIP_SIZE)
    .map((run) => ({ runId: run.id, outcome: outcomeOf(run) }))
    .toReversed();

const stateOf = ({ runs, watch }: { runs: readonly RunRecord[]; watch: unknown }): ProjectState => {
  const summary = summarize(runs);
  if (summary.attention > 0) {
    return 'attention';
  }
  if (summary.running > 0) {
    return 'running';
  }
  if (summary.queued > 0) {
    return 'queued';
  }
  if (runs.some((run) => run.status === 'paused')) {
    return 'paused';
  }
  return watch === null ? 'idle' : 'watching';
};

const waitText = (ms: number): string => {
  const minutes = Math.ceil(ms / MINUTE);
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`;
};

const runningLine = (runs: readonly RunRecord[]): string => {
  const running = runs.filter((run) => run.status === 'running');
  const phases = PHASES.filter((phase) => running.some((run) => run.phase === phase));
  const { queued } = summarize(runs);
  return [count(running.length, 'agent'), phases.join(', '), queued > 0 ? `${queued} queued` : '']
    .filter((part) => part !== '')
    .join(' · ');
};

const attentionLine = (runs: readonly RunRecord[]): string => {
  const stuck = runs.filter(needsAttention);
  const causes = new Set(
    stuck.map((run) => (run.error === null ? run.status : causeKey(run.error))),
  );
  return `${count(stuck.length, 'run')}, ${count(causes.size, 'cause')}`;
};

const watchLine = ({ watch, now }: CardContext): string => {
  const at = watch?.nextCheckAt ?? null;
  if (at === null) {
    return 'watching for ready issues';
  }
  const wait = Date.parse(at) - now;
  return wait <= 0 ? 'checking now' : `next check in ${waitText(wait)}`;
};

const idleLine = ({ runs, now }: { runs: readonly RunRecord[]; now: number }): string => {
  const [last] = finishedNewestFirst(runs);
  if (last === undefined) {
    return 'no runs yet';
  }
  const name = last.issue === null ? last.name : `#${last.issue.number}`;
  const word = isMerged(last) ? 'merged' : last.status;
  return `${name} ${word} · ${formatRelative(last.finishedAt ?? '', now)}`;
};

const lineOf = ({
  state,
  runs,
  context,
}: {
  state: ProjectState;
  runs: readonly RunRecord[];
  context: CardContext;
}): string => {
  const resumesAt = earliestResume(runs);
  const lines: Readonly<Record<ProjectState, () => string>> = {
    attention: () => attentionLine(runs),
    running: () => runningLine(runs),
    queued: () => `${summarize(runs).queued} queued`,
    paused: () =>
      resumesAt === undefined
        ? 'until the plan limit resets'
        : `until ${formatClock(resumesAt, context.timeZone)}`,
    watching: () => watchLine(context),
    idle: () => idleLine({ runs, now: context.now }),
  };
  return lines[state]();
};

// The card's state and its one most useful fact.
export const cardOf = ({
  runs,
  context,
}: {
  readonly runs: readonly RunRecord[];
  readonly context: CardContext;
}): Card => {
  const state = stateOf({ runs, watch: context.watch });
  return { state, line: lineOf({ state, runs, context }) };
};

// Theme tokens only, so every palette, High contrast included, colours the badges.
export const BADGE_COLORS = [
  'bg-status-running/15 text-status-running',
  'bg-status-done/15 text-status-done',
  'bg-status-incomplete/15 text-status-incomplete',
  'bg-status-failed/15 text-status-failed',
  'bg-status-stopped/15 text-status-stopped',
  'bg-status-interrupted/15 text-status-interrupted',
  'bg-status-queued/15 text-status-queued',
  'bg-primary/15 text-primary',
] as const;

const hash = (text: string): number =>
  [...text].reduce((sum, char) => (sum * 31 + (char.codePointAt(0) ?? 0)) >>> 0, 0);

export const badgeColor = (repo: string): string =>
  BADGE_COLORS[hash(repo) % BADGE_COLORS.length] ?? BADGE_COLORS[0];

export const badgeLetters = (label: string): string => {
  const words = (label.split('/').at(-1) ?? label).split(/[-_.\s]+/).filter((word) => word !== '');
  const letters =
    words.length > 1 ? words.slice(0, 2).map((word) => word.charAt(0)) : [...(words[0] ?? '')];
  return letters.slice(0, 2).join('').toUpperCase();
};
