import { useEffect, useRef, useState } from 'react';

import { actionKey, present, type Activity } from '@/lib/activity';
import { postAction, type ActionOutcome } from '@/lib/post-action';
import type { QuickAction } from '@/lib/quick-actions';
import type { ToastInput } from '@/lib/run-actions';
import { runLabel } from '@/lib/run-label';
import type { RunRecord } from '@/lib/types';

export interface QuickRequest {
  readonly action: QuickAction;
  readonly id: string;
  // Sent with a continue, for the next pass.
  readonly note?: string;
}

// One-click actions on runs that need attention. A run hides while its action runs.
export interface QuickActs {
  readonly act: (request: QuickRequest) => Promise<void>;
  readonly hidden: ReadonlySet<string>;
  // The refusal of a run's last action, by run id.
  readonly failures: ReadonlyMap<string, string>;
  // Runs whose action went through, but whose record hasn't changed for a minute.
  readonly stalled: ReadonlySet<string>;
}

// How long a run stays hidden after its action went through, waiting for its record to change.
export const STALL_MS = 60_000;

interface Writer {
  readonly token: string | null;
  readonly show: (toasts: readonly ToastInput[]) => void;
  readonly activity: Activity;
}

const BODIES: Readonly<Record<QuickAction, Readonly<Record<string, unknown>>>> = {
  continue: {},
  retry: {},
  resolve: { reason: null },
  // The card asked first: the discard goes through without a preview.
  discard: { confirm: true },
  ready: {},
  close: {},
};

// A run hides until its record changes, so it shows again if it needs attention once more.
const keyOf = (run: Pick<RunRecord, 'id' | 'finishedAt'>) => `${run.id}@${run.finishedAt ?? ''}`;

const toast = (outcome: ActionOutcome): ToastInput =>
  outcome.ok ? { kind: 'success', text: outcome.message } : { kind: 'error', text: outcome.reason };

export const useQuickActs = ({
  writer,
  runs,
}: {
  readonly writer: Writer;
  readonly runs: readonly RunRecord[];
}): QuickActs | null => {
  const [keys, setKeys] = useState<ReadonlySet<string>>(() => new Set());
  const [failures, setFailures] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [stalledKeys, setStalledKeys] = useState<ReadonlySet<string>>(() => new Set());
  const timersRef = useRef<readonly number[]>([]);
  useEffect(
    () => () => {
      timersRef.current.forEach((timer) => {
        window.clearTimeout(timer);
      });
    },
    [],
  );
  const { token, show, activity } = writer;
  if (token === null) {
    return null;
  }
  const hide = (key: string) => {
    setKeys((current) => new Set([...current, key]));
  };
  const unhide = (key: string) => {
    setKeys((current) => new Set([...current].filter((each) => each !== key)));
  };
  const fail = (id: string, reason: string | null) => {
    setFailures(
      (current) =>
        new Map([
          ...[...current].filter(([each]) => each !== id),
          ...(reason === null ? [] : [[id, reason] as const]),
        ]),
    );
  };
  const undo = (id: string, key: string) => async () => {
    const outcome = await postAction({ request: { action: 'unresolve', id, body: {} }, token });
    if (outcome.ok) {
      unhide(key);
    }
    show([toast(outcome)]);
  };
  const stall = (key: string) => {
    const timer = window.setTimeout(() => {
      unhide(key);
      setStalledKeys((current) => new Set([...current, key]));
    }, STALL_MS);
    timersRef.current = [...timersRef.current, timer];
  };
  const act = async ({ action, id, note }: QuickRequest) => {
    const run = runs.find((each) => each.id === id);
    const key = keyOf(run ?? { id, finishedAt: null });
    const request = { action, id, body: note === undefined ? BODIES[action] : { note } };
    const outcome = await activity.run({
      keys: [actionKey(request)],
      text: `${present(action)} ${runLabel(id)}…`,
      task: () => {
        hide(key);
        fail(id, null);
        return postAction({ request, token });
      },
      toasts: (answer) => [
        {
          ...toast(answer),
          ...(answer.ok && action === 'resolve' ? { undo: () => void undo(id, key)() } : {}),
        },
      ],
    });
    if (outcome === null) {
      return;
    }
    if (outcome.ok) {
      stall(key);
      return;
    }
    unhide(key);
    fail(id, outcome.reason);
  };
  const hidden = new Set(runs.filter((run) => keys.has(keyOf(run))).map((run) => run.id));
  const stalled = new Set(runs.filter((run) => stalledKeys.has(keyOf(run))).map((run) => run.id));
  return { act, hidden, failures, stalled };
};
