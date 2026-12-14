import { runRecord } from '#/test-support';
import { learnFromRuns } from './learn-from-runs.ts';
import type { Proposed } from './propose-lesson.ts';
import type { LessonEvent } from './types.ts';

const NOW = new Date('2026-12-10T00:00:00Z');
const event: LessonEvent = { kind: 'revert', runId: 'run-a', pr: 'pr', excerpt: 'x' };
const record = runRecord({
  id: 'run-a',
  status: 'done',
  repo: '/home/me/app',
  prUrl: 'pr',
  finishedAt: '2026-12-09T00:00:00Z',
});

const setup = ({ enabled = true, seen = new Set<string>(), closed = true } = {}) => {
  const propose = vi.fn<(event: LessonEvent) => Promise<Proposed>>(async () => ({
    kind: 'opened',
    url: 'u',
  }));
  const events = vi.fn(async () => [event]);
  const mark = vi.fn<(key: string) => Promise<void>>(async () => undefined);
  const warn = vi.fn();
  const run = (records = [record]) =>
    learnFromRuns({
      records,
      repo: '/home/me/app',
      enabled,
      now: NOW,
      tools: {
        events,
        propose,
        closed: async () => closed,
        seen: async (key) => seen.has(key),
        mark,
        log: vi.fn(),
        warn,
      },
    });
  return { propose, events, mark, warn, run };
};

describe('learnFromRuns', () => {
  it('proposes a rule for an event, once', async () => {
    const seen = new Set<string>();
    const { propose, mark, run } = setup({ seen });
    mark.mockImplementation(async (key: string) => void seen.add(key));

    await run();
    await run();

    expect(propose).toHaveBeenCalledTimes(1);
    expect(mark).toHaveBeenCalledWith('run-a-revert');
  });

  it('stops reading a run once its pull request is closed and its events were checked', async () => {
    const seen = new Set<string>();
    const { events, mark, run } = setup({ seen });
    mark.mockImplementation(async (key: string) => void seen.add(key));

    await run();
    await run();

    expect(events).toHaveBeenCalledTimes(1);
    expect(mark).toHaveBeenCalledWith('run-a-scanned');
  });

  it('reads a run again while its pull request is open', async () => {
    const { events, mark, run } = setup({ closed: false });

    await run();
    await run();

    expect(events).toHaveBeenCalledTimes(2);
    expect(mark).not.toHaveBeenCalledWith('run-a-scanned');
  });

  it('does nothing while off', async () => {
    const { events, propose, run } = setup({ enabled: false });

    await run();

    expect(events).not.toHaveBeenCalled();
    expect(propose).not.toHaveBeenCalled();
  });

  it('skips runs of another repo, unfinished runs, and old runs', async () => {
    const { events, run } = setup();

    await run([
      { ...record, repo: '/home/me/other' },
      { ...record, status: 'failed' },
      { ...record, prUrl: null },
      { ...record, finishedAt: '2026-11-01T00:00:00Z' },
    ]);

    expect(events).not.toHaveBeenCalled();
  });

  it('warns and goes on when a proposal fails, without marking the event', async () => {
    const { propose, mark, warn, run } = setup();
    propose.mockRejectedValue(new Error('push refused'));

    await run();

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('push refused'));
    expect(mark).not.toHaveBeenCalled();
  });
});
