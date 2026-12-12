import { shortRunId } from '#/shared';

import { errorExcerpt } from '#/run-view';
import { isActive, needsAttention, runTitle } from '#/run-view';
import type { NotificationStep } from '@/sw/notification-click';

import { recommendedStep } from './quick-actions';
import type { RunRecord } from './types';

export interface RunEvent {
  readonly kind: 'attention' | 'finished';
  readonly run: RunRecord;
}

export interface RunNotification {
  readonly tag: string;
  readonly title: string;
  readonly body: string;
  readonly runId: string | null;
  readonly attention: boolean;
  // The recommended step a notification action can take, when the run allows it.
  readonly step: NotificationStep | null;
  // A notice of several runs needing you: it opens triage mode.
  readonly triage: boolean;
}

const stepFor = (run: RunRecord): NotificationStep | null => {
  const step = recommendedStep(run);
  return step !== 'resolve' && run.allowedActions.includes(step) ? step : null;
};

export const eventFor = (run: RunRecord): RunEvent | null => {
  if (needsAttention(run)) {
    return { kind: 'attention', run };
  }
  return run.status === 'done' ? { kind: 'finished', run } : null;
};

// Only transitions count: nothing on the first load, nothing for a run first seen already ended.
export const diffRuns = (lists: {
  readonly previous: readonly RunRecord[] | null;
  readonly next: readonly RunRecord[];
}): readonly RunEvent[] => {
  const { previous, next } = lists;
  if (previous === null) {
    return [];
  }
  const before = new Map(previous.map((run) => [run.id, run.status]));
  return next
    .filter((run) => before.has(run.id) && before.get(run.id) !== run.status)
    .map(eventFor)
    .filter((event) => event !== null);
};

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

const finishedBody = (run: RunRecord): string =>
  [
    run.commits === null ? null : plural(run.commits, 'commit'),
    run.prUrl === null ? null : 'pull request opened',
  ]
    .filter((part) => part !== null)
    .join(' · ') || 'The run is done.';

export const runNotification = (event: RunEvent): RunNotification => {
  const { run } = event;
  const attention = event.kind === 'attention';
  return {
    tag: `run-${run.id}`,
    title: `${runTitle(run)} ${attention ? run.status : 'finished'} · ${shortRunId(run.id)}`,
    body: attention
      ? run.error === null
        ? `The run ${run.status}.`
        : errorExcerpt(run.error)
      : finishedBody(run),
    runId: run.id,
    attention,
    step: attention ? stepFor(run) : null,
    triage: false,
  };
};

const batchNotification = (members: readonly RunRecord[]): RunNotification => {
  const done = members.filter((run) => run.status === 'done').length;
  const attention = members.filter(needsAttention).length;
  const batchId = members[0]?.batchId ?? '';
  return {
    tag: `batch-${batchId}`,
    title: `Batch ${batchId} finished`,
    body: [
      `${done} of ${plural(members.length, 'run')} finished`,
      attention > 0 ? `${attention} needs attention` : null,
    ]
      .filter((part) => part !== null)
      .join(' · '),
    runId: null,
    attention: attention > 0,
    step: null,
    triage: false,
  };
};

// Several runs of a batch that end together, and end it, make one summary instead of one each.
export const coalesce = (input: {
  readonly events: readonly RunEvent[];
  readonly runs: readonly RunRecord[];
}): readonly RunNotification[] => {
  const byBatch = Map.groupBy(input.events, (event) => event.run.batchId);
  return [...byBatch].flatMap(([batchId, events]) => {
    const members = input.runs.filter((run) => run.batchId === batchId);
    const ended = members.length > 0 && members.every((run) => !isActive(run.status));
    return ended && events.length > 1 ? [batchNotification(members)] : events.map(runNotification);
  });
};

type NotificationKind = 'attention' | 'batches';

// A batch summary of runs needing attention counts as both, so either switch shows it.
export const kindsOf = (notification: RunNotification): readonly NotificationKind[] => {
  if (notification.runId !== null || notification.triage) {
    return [notification.attention ? 'attention' : 'batches'];
  }
  return notification.attention ? ['attention', 'batches'] : ['batches'];
};

export const attentionCount = (runs: readonly RunRecord[]): number =>
  runs.filter(needsAttention).length;

export const documentTitle = (attention: number): string =>
  attention > 0 ? `(${attention}) sandwright` : 'sandwright';

export const parseSwitch = (value: string | null): boolean | null => {
  if (value === 'on') {
    return true;
  }
  return value === 'off' ? false : null;
};

export const isSoundOn = (state: {
  readonly stored: boolean | null;
  readonly notificationsOn: boolean;
}): boolean => state.stored ?? state.notificationsOn;
