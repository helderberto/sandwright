import { isActive, summarize, type RunSummary } from '#/run-view';
import type { RunRecord } from './types';

export type SummaryWindow = '1h' | '24h' | '7d' | 'all';

export interface Landed {
  readonly merged: number;
  readonly finished: number;
}

export interface WindowSummary extends RunSummary {
  readonly landed: Landed;
}

export const SUMMARY_WINDOWS: readonly SummaryWindow[] = ['1h', '24h', '7d', 'all'];

export const DEFAULT_WINDOW: SummaryWindow = '24h';

const HOUR = 3_600_000;

const SPAN: Readonly<Record<SummaryWindow, number>> = {
  '1h': HOUR,
  '24h': 24 * HOUR,
  '7d': 7 * 24 * HOUR,
  all: Infinity,
};

export const isSummaryWindow = (value: string): value is SummaryWindow =>
  SUMMARY_WINDOWS.some((window) => window === value);

interface WindowOptions {
  readonly runs: readonly RunRecord[];
  readonly window: SummaryWindow;
  readonly now: number;
}

// A queued run has not started yet, so its queue time stands in.
export const runsInWindow = (options: WindowOptions): readonly RunRecord[] =>
  options.runs.filter(
    (run) => Date.parse(run.startedAt ?? run.queuedAt) >= options.now - SPAN[options.window],
  );

export const landedRate = (runs: readonly RunRecord[]): Landed => {
  const finished = runs.filter((run) => !isActive(run.status));
  return {
    merged: finished.filter((run) => run.status === 'done' && run.batch?.merge === true).length,
    finished: finished.length,
  };
};

export const formatRate = (landed: Landed): string =>
  landed.finished === 0 ? '–' : `${Math.round((landed.merged / landed.finished) * 100)}%`;

// Running and queued are always the current number; the rest count runs started in the window.
export const summarizeWindow = (options: WindowOptions): WindowSummary => {
  const current = summarize(options.runs);
  const inWindow = runsInWindow(options);
  const windowed = summarize(inWindow);
  return {
    running: current.running,
    queued: current.queued,
    done: windowed.done,
    attention: windowed.attention,
    landed: landedRate(inWindow),
  };
};
