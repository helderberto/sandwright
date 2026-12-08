import { createElement as h } from 'react';
import { render } from 'ink-testing-library';

import type { RunRecord } from '#/run-view';
import { makeRun, triaged } from '#/test-support';

import { initialState } from './select.ts';
import { StatusApp } from './status-app.ts';
import type { ActionOutcome, Snapshot } from './types.ts';

const unexpectedAct = async (): Promise<ActionOutcome> => {
  throw new Error('no action expected');
};

const NOW = Date.parse('2026-01-10T12:00:00.000Z');
const POLL_MS = 1000;

const docs = makeRun({ id: 'docs-1', name: 'docs', status: 'done' });
const sort = makeRun({
  id: 'sort-2',
  name: 'sort',
  batchId: 'b2',
  status: 'running',
  finishedAt: null,
  queuedAt: '2026-01-10T11:00:00.000Z',
});
const snapshot: Snapshot = { runs: triaged([docs, sort]), maxAgents: 2, now: NOW };

const flush = () => new Promise((resolve) => setImmediate(resolve));

const agentLines = (count: number) => [
  'Iteration 1/10',
  ...Array.from({ length: count }, (_, i) => `line ${i}`),
];

const start = (readLog: (run: RunRecord) => Promise<readonly string[]>) => {
  // Each tick reads a new time, as the clock moves on.
  const read = vi.fn(async () => ({ ...snapshot, now: NOW + read.mock.calls.length }));
  return render(
    h(StatusApp, {
      initial: initialState({ snapshot, width: 120 }),
      read,
      readLog,
      act: unexpectedAct,
      pollMs: POLL_MS,
      color: false,
      onQuit: () => undefined,
    }),
  );
};

const tick = async () => {
  vi.advanceTimersByTime(POLL_MS);
  // The snapshot, the render, the log read, then its render.
  await Array.from({ length: 5 }).reduce<Promise<unknown>>((done) => done.then(flush), flush());
};

const logPart = (frame: string | undefined) => frame?.slice(frame.indexOf('Log')) ?? '';

describe('StatusApp: log', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  });

  it('reads only the selected run log, once a run is open', async () => {
    const readLog = vi.fn<(run: RunRecord) => Promise<readonly string[]>>(async () =>
      agentLines(2),
    );
    const { stdin, lastFrame, unmount } = start(readLog);
    await flush();

    expect(readLog).not.toHaveBeenCalled();

    stdin.write('\r');
    await flush();
    await tick();

    expect(readLog.mock.calls.map(([run]) => run.id)).toEqual(['sort-2', 'sort-2']);
    expect(lastFrame()).toMatch(/── Agent\s+Iteration 1\/10\s+line 0\s+line 1/);
    unmount();
  });

  it('shows the new lines while following, and stays put after scrolling back', async () => {
    const readLog = vi
      .fn<(run: RunRecord) => Promise<readonly string[]>>(async () => agentLines(60))
      .mockResolvedValueOnce(agentLines(40))
      .mockResolvedValueOnce(agentLines(50));
    const { stdin, lastFrame, unmount } = start(readLog);
    await flush();
    stdin.write('\r');
    await flush();
    stdin.write('f');
    await flush();

    await tick();

    expect(lastFrame()).toMatch(/Log · following[\s\S]*line 49/);

    stdin.write('u');
    await flush();
    const back = logPart(lastFrame());
    await tick();

    expect(readLog).toHaveBeenCalledTimes(3);
    expect(back).not.toContain('line 49');
    expect(logPart(lastFrame())).toEqual(back);
    unmount();
  });
});
