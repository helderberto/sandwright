import { useInput, useWindowSize } from 'ink';
import { createElement as h, useEffect, useReducer } from 'react';

import { errorMessage } from '#/shared';
import { keyName } from './key-name.ts';
import { reduce } from './reducer.ts';
import { selectedRun } from './select.ts';
import { StatusView } from './status-view.ts';
import type { RunRecord } from '#/run-view';
import type { ActionOutcome, ActionRequest, Snapshot, ViewState } from './types.ts';

interface StatusAppProps {
  readonly initial: ViewState;
  readonly read: () => Promise<Snapshot>;
  readonly readLog: (run: RunRecord) => Promise<readonly string[]>;
  readonly act: (request: ActionRequest) => Promise<ActionOutcome>;
  readonly pollMs: number;
  readonly color: boolean;
  readonly onQuit: () => void;
}

export const StatusApp = ({
  initial,
  read,
  readLog,
  act,
  pollMs,
  color,
  onQuit,
}: StatusAppProps) => {
  const [state, dispatch] = useReducer(reduce, initial);
  const { columns } = useWindowSize();

  useInput((input, key) => dispatch({ type: 'key', name: keyName({ input, key }) }));

  useEffect(() => {
    const timer = setInterval(() => {
      read()
        .then((snapshot) => dispatch({ type: 'tick', snapshot }))
        // A read that fails keeps the last runs on screen until the next tick.
        .catch(() => undefined);
    }, pollMs);
    return () => clearInterval(timer);
  }, [read, pollMs]);

  const run = state.open ? selectedRun(state) : null;

  // Only the open run's log, again on each tick.
  useEffect(() => {
    if (run === null) {
      return;
    }
    readLog(run)
      .then((lines) => dispatch({ type: 'log', runId: run.id, lines }))
      .catch(() => undefined);
  }, [run, readLog, state.now]);

  // The action asked for, then the runs read again so its effect shows at once.
  useEffect(() => {
    if (state.pending === null) {
      return;
    }
    act(state.pending)
      .catch((error: unknown) => ({
        ok: false as const,
        reason: errorMessage(error),
      }))
      .then((result) => {
        dispatch({ type: 'acted', result });
        return read();
      })
      .then((snapshot) => dispatch({ type: 'tick', snapshot }))
      .catch(() => undefined);
  }, [state.pending, act, read]);

  useEffect(() => {
    dispatch({ type: 'resize', width: columns });
  }, [columns]);

  useEffect(() => {
    if (state.quit) {
      onQuit();
    }
  }, [state.quit, onQuit]);

  return h(StatusView, { state, color });
};
