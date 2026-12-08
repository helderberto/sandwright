import { EventEmitter } from 'node:events';

import { makeRun, triaged } from '#/test-support';

import { runStatusApp } from './run-status-app.ts';
import type { ActionOutcome } from './types.ts';

const unexpectedAct = async (): Promise<ActionOutcome> => {
  throw new Error('no action expected');
};

class FakeStdout extends EventEmitter {
  readonly columns = 120;
  readonly rows = 40;
  readonly isTTY = true;
  readonly frames: string[] = [];
  write = (frame: string) => this.frames.push(frame) > 0;
}

class FakeStdin extends EventEmitter {
  readonly isTTY = true;
  data: string | null = null;
  setEncoding() {}
  setRawMode() {}
  resume() {}
  pause() {}
  ref() {}
  unref() {}
  read = () => {
    const { data } = this;
    this.data = null;
    return data;
  };
  type(text: string) {
    this.data = text;
    this.emit('readable');
  }
}

const snapshot = {
  runs: triaged([makeRun({ name: 'docs', status: 'done' })]),
  maxAgents: 2,
  now: Date.parse('2026-01-10T12:00:00.000Z'),
};

describe('runStatusApp', () => {
  it('reads the runs, draws them, and returns once q is pressed', async () => {
    const stdout = new FakeStdout();
    const stdin = new FakeStdin();
    const read = vi.fn(async () => snapshot);

    // Fakes with only what Ink reads, as ink-testing-library does.
    const streams = {
      stdout: stdout as unknown as NodeJS.WriteStream,
      stdin: stdin as unknown as NodeJS.ReadStream,
    };

    const done = runStatusApp({
      read,
      readLog: async () => [],
      act: unexpectedAct,
      color: false,
      pollMs: 60_000,
      streams,
    });
    await vi.waitFor(() => expect(stdout.frames.join('')).toContain('docs'));
    stdin.type('q');

    await expect(done).resolves.toBe(0);
    expect(read).toHaveBeenCalledOnce();
  });
});
