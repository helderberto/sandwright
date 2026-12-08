import { createElement as h } from 'react';
import { render } from 'ink-testing-library';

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

const noLog = async (): Promise<readonly string[]> => [];

const start = (read: () => Promise<Snapshot>, readLog = noLog) => {
  const onQuit = vi.fn<() => void>();
  const app = render(
    h(StatusApp, {
      initial: initialState({ snapshot, width: 120 }),
      read,
      readLog,
      act: unexpectedAct,
      pollMs: POLL_MS,
      color: false,
      onQuit,
    }),
  );
  return { ...app, onQuit };
};

describe('StatusApp', () => {
  it('moves the selection on j', async () => {
    const { stdin, lastFrame, unmount } = start(async () => snapshot);
    await flush();

    stdin.write('j');
    await flush();

    expect(lastFrame()).toMatch(/› ✓ \w{6} +docs/);
    unmount();
  });

  it('reads the runs again on each tick', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const added = makeRun({ id: 'lint-3', name: 'lint', batchId: 'b3', status: 'queued' });
    const read = vi.fn(async () => ({ ...snapshot, runs: triaged([docs, sort, added]) }));
    const { lastFrame, unmount } = start(read);

    vi.advanceTimersByTime(POLL_MS);
    await flush();
    await flush();

    expect(read).toHaveBeenCalledOnce();
    expect(lastFrame()).toContain('lint');
    unmount();
  });

  it('quits on q', async () => {
    const { stdin, onQuit, unmount } = start(async () => snapshot);
    await flush();

    stdin.write('q');
    await flush();

    expect(onQuit).toHaveBeenCalledOnce();
    unmount();
  });
});
