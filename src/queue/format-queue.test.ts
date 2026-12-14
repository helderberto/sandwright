import { formatQueue } from './format-queue.ts';
import type { QueueEntry } from './types.ts';

const entry = (overrides: Partial<QueueEntry>): QueueEntry => ({
  number: 1,
  title: 'Title',
  url: '',
  priority: 'normal',
  blockers: [],
  ...overrides,
});

describe('formatQueue', () => {
  it('numbers ready issues in run order, then lists what blocked ones wait for', () => {
    expect(
      formatQueue({
        ready: [
          entry({ number: 12, title: 'Sort the table', priority: 'high' }),
          entry({ number: 7, title: 'Fix login' }),
        ],
        blocked: [entry({ number: 140, title: 'Paging', priority: 'low', blockers: [12, 7] })],
      }),
    ).toEqual([
      'Up next:',
      '  1. #12  high    Sort the table',
      '  2. #7   normal  Fix login',
      '',
      'Blocked:',
      '  #140  low  Paging  waits for #12, #7',
    ]);
  });

  it('says when nothing is ready', () => {
    expect(formatQueue({ ready: [], blocked: [] })).toEqual([
      'No agent-ready issues. Label one agent-ready, or run sandwright triage.',
    ]);
    expect(formatQueue({ ready: [], blocked: [entry({ blockers: [3] })] })[0]).toBe(
      'Up next: nothing ready to run.',
    );
  });

  it('lists the chains a stuck blocker stops, after the blocked ones', () => {
    expect(
      formatQueue({
        ready: [],
        blocked: [entry({ number: 12, blockers: [9] })],
        stuck: ['#12 waits on #9, stuck: conflicts with main'],
      }).slice(-3),
    ).toEqual(['', 'Stuck:', '  #12 waits on #9, stuck: conflicts with main']);
  });

  it('names the next chore, even with no issue ready', () => {
    const chore = { brief: 'chores/deps.md', at: '2026-12-08T00:00:00.000Z' };

    expect(
      formatQueue({ ready: [entry({ number: 7, title: 'Fix' })], blocked: [], chore }).slice(-2),
    ).toEqual(['', 'Next chore: chores/deps.md, due 2026-12-08T00:00:00.000Z']);
    expect(formatQueue({ ready: [], blocked: [], chore })).toContain(
      'Next chore: chores/deps.md, due 2026-12-08T00:00:00.000Z',
    );
  });
});
