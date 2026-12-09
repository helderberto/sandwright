import { isActive, summarize } from '#/run-view';

import { runsInWindow, type SummaryWindow } from './summary-window';
import type { RunRecord } from './types';

export interface TileValues {
  readonly running: number;
  readonly started: number;
  readonly attention: number;
  readonly successRate: string;
  readonly firstTryRate: string;
}

const percent = (part: number, whole: number): string =>
  whole === 0 ? '–' : `${Math.round((part / whole) * 100)}%`;

// Running is current; the rest count the runs started in the window.
export const tileValues = (options: {
  readonly runs: readonly RunRecord[];
  readonly window: SummaryWindow;
  readonly now: number;
}): TileValues => {
  const inWindow = runsInWindow(options);
  const finished = inWindow.filter((run) => !isActive(run.status));
  const merged = inWindow.filter((run) => run.status === 'done' && run.batch?.merge === true);
  return {
    running: summarize(options.runs).running,
    started: inWindow.length,
    attention: summarize(inWindow).attention,
    successRate: percent(inWindow.filter((run) => run.status === 'done').length, finished.length),
    firstTryRate: percent(merged.filter((run) => run.passes.length <= 1).length, merged.length),
  };
};
