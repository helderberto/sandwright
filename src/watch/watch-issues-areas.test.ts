import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { watchIssues } from './watch-issues.ts';
import type { PickedIssue } from './types.ts';

const raw = (number: number, areas: readonly string[]) => ({
  number,
  title: `Issue ${number}`,
  body: '',
  labels: [{ name: 'agent-ready' }, ...areas.map((area) => ({ name: `area:${area}` }))],
  blockedBy: { nodes: [] },
  parent: null,
});

// Lets every already-settled promise run its callbacks.
const settle = () => new Promise((resolve) => setImmediate(resolve));

// Waits only for a run to end or the watch to stop, never for the clock.
const untilAborted = ({ signal }: { signal: AbortSignal }) =>
  new Promise<void>((resolve) => {
    signal.addEventListener('abort', () => resolve(), { once: true });
  });

describe('watchIssues areas', () => {
  it('runs one issue per area, lets another area take a slot, and starts the next once it ends', async () => {
    const gh = vi.fn<Exec>(async () =>
      JSON.stringify([raw(119, ['dashboard']), raw(120, ['dashboard']), raw(121, ['hooks'])]),
    );
    const runs = new Map(
      [119, 120, 121].map((number) => [number, Promise.withResolvers<string>()]),
    );
    const start = vi.fn(async ({ issue }: PickedIssue) => runs.get(issue.number)?.promise ?? '');
    const started = () => start.mock.calls.map(([{ issue }]) => issue.number);
    const controller = new AbortController();

    const done = watchIssues({
      labels: DEFAULT_LABEL_NAMES,
      gh,
      start,
      succeeded: () => true,
      limit: 3,
      pollMs: 60_000,
      dailyBudgetMs: null,
      signal: controller.signal,
      warn: vi.fn(),
      sleep: untilAborted,
    });
    await vi.waitFor(() => expect(started()).toEqual([119, 121]));

    runs.get(119)?.resolve('done');
    await vi.waitFor(() => expect(started()).toEqual([119, 121, 120]));

    runs.get(120)?.resolve('done');
    runs.get(121)?.resolve('done');
    await settle();
    controller.abort();
    expect(await done).toEqual(['done', 'done', 'done']);
  });
});
