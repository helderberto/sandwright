import { render } from 'ink';
import { createElement as h } from 'react';

import { initialState } from './select.ts';
import { StatusApp } from './status-app.ts';
import type { RunRecord } from '#/run-view';
import type { ActionOutcome, ActionRequest, Snapshot } from './types.ts';

interface Streams {
  readonly stdout: NodeJS.WriteStream;
  readonly stdin: NodeJS.ReadStream;
}

interface RunStatusAppOptions {
  readonly read: () => Promise<Snapshot>;
  readonly readLog: (run: RunRecord) => Promise<readonly string[]>;
  readonly act: (request: ActionRequest) => Promise<ActionOutcome>;
  readonly color: boolean;
  readonly pollMs: number;
  readonly streams?: Streams;
}

// Draws the view on the terminal's alternate screen until q, or Ctrl-C.
export const runStatusApp = async ({
  read,
  readLog,
  act,
  color,
  pollMs,
  streams = process,
}: RunStatusAppOptions): Promise<number> => {
  const snapshot = await read();
  const quit = Promise.withResolvers<undefined>();
  const instance = render(
    h(StatusApp, {
      initial: initialState({ snapshot, width: streams.stdout.columns }),
      read,
      readLog,
      act,
      pollMs,
      color,
      onQuit: () => quit.resolve(undefined),
    }),
    {
      stdout: streams.stdout,
      stdin: streams.stdin,
      alternateScreen: true,
      // Ink draws only the last frame when CI is set. The caller opens this view only on a TTY.
      interactive: true,
      patchConsole: false,
    },
  );
  await Promise.race([quit.promise, instance.waitUntilExit()]);
  instance.unmount();
  return 0;
};
