import { PASS_REASON, RUN_STATUS, totalCost } from '#/shared';
import type { ScoreboardWindow, ScoredRun, ScoreRow } from './types.ts';
import { WINDOW_MS } from './window.ts';

const IN_FLIGHT: readonly string[] = [RUN_STATUS.queued, RUN_STATUS.running, RUN_STATUS.paused];

const REWORK: readonly string[] = [PASS_REASON.checkFailed, PASS_REASON.reviewChanges];

// The agent and model that ended the run, which landed the work if anything did.
const finalChoice = (run: ScoredRun) => {
  const last = run.passes.findLast(
    ({ agent, model }) => agent !== undefined && model !== undefined,
  );
  return { agent: last?.agent ?? run.agent, model: last?.model ?? run.model };
};

const merged = (run: ScoredRun) => run.status === RUN_STATUS.done && run.batch?.merge === true;

const rowOf = (runs: readonly ScoredRun[]): ScoreRow => {
  const { agent, model } = finalChoice(runs[0] as ScoredRun);
  const wins = runs.filter(merged);
  const cost = totalCost(runs);
  return {
    agent,
    model,
    finished: runs.length,
    merged: wins.length,
    mergedRate: wins.length / runs.length,
    costPerMerged: cost === null || wins.length === 0 ? null : cost / wins.length,
    reworkPasses: runs
      .flatMap(({ passes }) => passes)
      .filter(({ reason }) => REWORK.includes(reason)).length,
  };
};

// Per agent and model, how the finished runs started in the window did, best first.
export const scoreboard = ({
  runs,
  window,
  now,
}: {
  runs: readonly ScoredRun[];
  window: ScoreboardWindow;
  now: number;
}): readonly ScoreRow[] => {
  const groups = Map.groupBy(
    runs.filter(
      (run) =>
        !IN_FLIGHT.includes(run.status) &&
        Date.parse(run.startedAt ?? run.queuedAt) >= now - WINDOW_MS[window],
    ),
    (run) => {
      const { agent, model } = finalChoice(run);
      return `${agent}\u0000${model}`;
    },
  );
  return [...groups.values()]
    .map(rowOf)
    .toSorted((a, b) => b.merged - a.merged || b.finished - a.finished);
};
