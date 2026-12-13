import type { Issue } from '#/issues';
import { heldArea, type AreaHolder } from '#/shared';
import { MACHINE_BACKOFF_MS, MACHINE_RETRIES } from './constants.ts';
import type { Attempt, PickedIssue } from './types.ts';

const MAX_ATTEMPTS = 2;

// Each pick holds its areas, so a later issue sharing one waits like one held by a running issue.
const freeOfAreas = ({
  picks,
  holders,
}: {
  picks: readonly PickedIssue[];
  holders: readonly AreaHolder[];
}): readonly PickedIssue[] =>
  picks.reduce<{ kept: readonly PickedIssue[]; held: readonly AreaHolder[] }>(
    ({ kept, held }, pick) =>
      heldArea({ areas: pick.issue.areas, holders: held }) === null
        ? { kept: [...kept, pick], held: [...held, pick.issue] }
        : { kept, held },
    { kept: [], held: holders },
  ).kept;

const backoffMs = (stops: number) => MACHINE_BACKOFF_MS * 2 ** (stops - 1);

// A stop on the machine retries on its own, after a backoff, and doesn't use up the attempts.
const machineWait = ({ past, now }: { past: readonly Attempt[]; now: number }) => {
  const stops = past.filter(({ machine }) => machine === true);
  const last = past.at(-1);
  if (stops.length === 0 || last?.machine !== true) {
    return { ready: stops.length < MACHINE_RETRIES, after: false };
  }
  return {
    ready: stops.length < MACHINE_RETRIES && now - (last.at ?? 0) >= backoffMs(stops.length),
    after: true,
  };
};

// An issue runs once per watch, and once more if that run failed. A machine stop retries on its
// own, until MACHINE_RETRIES stops, and doesn't count as a failed run.
// It waits while a running issue, or one picked before it, shares one of its areas.
export const pickReady = ({
  ready,
  running,
  holders,
  attempts,
  now = Date.now(),
}: {
  ready: readonly Issue[];
  running: readonly number[];
  holders: readonly AreaHolder[];
  attempts: readonly Attempt[];
  now?: number;
}): readonly PickedIssue[] =>
  freeOfAreas({
    picks: ready
      .filter(({ number }) => !running.includes(number))
      .map((issue) => ({
        issue,
        past: attempts.filter((attempt) => attempt.issue === issue.number),
      }))
      .map(({ issue, past }) => ({
        issue,
        past,
        wait: machineWait({ past, now }),
        agentRuns: past.filter(({ machine }) => machine !== true),
      }))
      .filter(
        ({ past, wait, agentRuns }) =>
          wait.ready && agentRuns.length < MAX_ATTEMPTS && past.every(({ ok }) => !ok),
      )
      .map(({ issue, past, wait }) => ({
        issue,
        retry: past.length > 0,
        ...(wait.after ? { afterMachineStop: true } : {}),
      })),
    holders,
  });
