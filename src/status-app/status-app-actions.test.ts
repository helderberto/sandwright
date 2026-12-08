import { createElement as h } from 'react';
import { render } from 'ink-testing-library';

import { shortRunId } from '#/shared';
import { makeRun, triaged } from '#/test-support';

import { initialState } from './select.ts';
import { StatusApp } from './status-app.ts';
import type { ActionOutcome, ActionRequest, Snapshot } from './types.ts';

const NOW = Date.parse('2026-01-10T12:00:00.000Z');

const sort = makeRun({ id: 'sort-1', name: 'sort', brief: 'sort', status: 'failed' });
const lint = makeRun({
  id: 'lint-2',
  name: 'lint',
  brief: 'lint',
  batchId: 'b2',
  status: 'blocked',
  queuedAt: '2026-01-10T11:00:00.000Z',
});
const snapshot: Snapshot = { runs: triaged([sort, lint]), maxAgents: 2, now: NOW };

const flush = () => new Promise((resolve) => setImmediate(resolve));

const typeKeys = async (stdin: { write: (data: string) => void }, keys: readonly string[]) => {
  for (const key of keys) {
    stdin.write(key);
    await flush();
  }
};

const start = ({
  act = vi.fn(async (): Promise<ActionOutcome> => ({ ok: true, message: 'Done.' })),
  read = async () => snapshot,
  initial = snapshot,
}: {
  act?: (request: ActionRequest) => Promise<ActionOutcome>;
  read?: () => Promise<Snapshot>;
  initial?: Snapshot;
} = {}) => {
  const app = render(
    h(StatusApp, {
      initial: initialState({ snapshot: initial, width: 120 }),
      read,
      readLog: async () => [],
      act,
      pollMs: 60_000,
      color: false,
      onQuit: () => undefined,
    }),
  );
  return { ...app, act };
};

describe('StatusApp: actions', () => {
  it('continues with the note typed in the prompt', async () => {
    const { stdin, lastFrame, act, unmount } = start();
    await flush();

    await typeKeys(stdin, ['c', 'u', 's', 'e']);
    expect(lastFrame()).toContain(`Note for the next pass of ${shortRunId(lint.id)} lint`);
    expect(lastFrame()).toContain('enter continue');
    await typeKeys(stdin, ['\r']);

    expect(act).toHaveBeenCalledWith({ action: 'continue', runId: lint.id, note: 'use' });
    expect(lastFrame()).toContain('Done.');
    unmount();
  });

  it('continues without a note on enter alone', async () => {
    const { stdin, act, unmount } = start();
    await flush();

    await typeKeys(stdin, ['c', '\r']);

    expect(act).toHaveBeenCalledWith({ action: 'continue', runId: lint.id });
    unmount();
  });

  it.each([
    ['r', 'retry'],
    ['e', 'resolve'],
    ['s', 'stop'],
  ] as const)('acts on %s at once', async (name, action) => {
    const { stdin, act, unmount } = start();
    await flush();

    await typeKeys(stdin, [name]);

    expect(act).toHaveBeenCalledWith({ action, runId: lint.id });
    unmount();
  });

  it('discards only after the confirm that names the run', async () => {
    const { stdin, lastFrame, act, unmount } = start();
    await flush();

    await typeKeys(stdin, ['x']);
    expect(lastFrame()).toContain(`Discard ${shortRunId(lint.id)} lint?`);
    expect(act).not.toHaveBeenCalled();
    await typeKeys(stdin, ['y']);

    expect(act).toHaveBeenCalledWith({ action: 'discard', runId: lint.id });
    unmount();
  });

  it('shows a failed action in the footer, and keeps the run selected', async () => {
    const act = vi.fn(async (): Promise<ActionOutcome> => ({
      ok: false,
      reason: 'Its process is gone.',
    }));
    const { stdin, lastFrame, unmount } = start({ act });
    await flush();

    await typeKeys(stdin, ['s']);

    expect(lastFrame()).toContain('Its process is gone.');
    expect(lastFrame()).toMatch(/› . \w{6} +lint/);
    unmount();
  });

  it('shows a thrown action as an error too', async () => {
    const act = vi.fn(async (): Promise<ActionOutcome> => {
      throw new Error('disk full');
    });
    const { stdin, lastFrame, unmount } = start({ act });
    await flush();

    await typeKeys(stdin, ['e']);

    expect(lastFrame()).toContain('disk full');
    unmount();
  });

  it('reads the runs again once an action answers', async () => {
    const read = vi.fn(async () => ({ ...snapshot, runs: triaged([sort]) }));
    const { stdin, lastFrame, unmount } = start({ read });
    await flush();

    await typeKeys(stdin, ['e']);
    await flush();

    expect(read).toHaveBeenCalledOnce();
    expect(lastFrame()).not.toContain('lint');
    unmount();
  });

  it('moves to the next run that needs you on n, then says none are left', async () => {
    const { stdin, lastFrame, unmount } = start();
    await flush();

    await typeKeys(stdin, ['n']);
    expect(lastFrame()).toMatch(/› . \w{6} +sort/);
    await typeKeys(stdin, ['n']);
    expect(lastFrame()).toMatch(/› . \w{6} +lint/);
    unmount();
  });

  it('says so on n when nothing else needs you', async () => {
    const { stdin, lastFrame, unmount } = start({
      initial: { ...snapshot, runs: triaged([lint]) },
    });
    await flush();

    await typeKeys(stdin, ['n']);

    expect(lastFrame()).toContain('Nothing else needs you.');
    unmount();
  });
});
