import type { Issue } from '#/issues';
import { heldArea, type AreaHolder } from '#/shared';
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

// An issue runs once per watch, and once more if that run failed.
// It waits while a running issue, or one picked before it, shares one of its areas.
export const pickReady = ({
  ready,
  running,
  holders,
  attempts,
}: {
  ready: readonly Issue[];
  running: readonly number[];
  holders: readonly AreaHolder[];
  attempts: readonly Attempt[];
}): readonly PickedIssue[] =>
  freeOfAreas({
    picks: ready
      .filter(({ number }) => !running.includes(number))
      .map((issue) => ({
        issue,
        past: attempts.filter((attempt) => attempt.issue === issue.number),
      }))
      .filter(({ past }) => past.length < MAX_ATTEMPTS && past.every(({ ok }) => !ok))
      .map(({ issue, past }) => ({ issue, retry: past.length > 0 })),
    holders,
  });
