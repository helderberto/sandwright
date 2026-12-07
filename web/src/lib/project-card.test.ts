import { makeRun } from '@/test-support/make-run';
import type { RunRecord } from '@/lib/types';

import { badgeColor, badgeLetters, BADGE_COLORS, cardOf, outcomeStrip } from './project-card';

const NOW = Date.parse('2026-12-07T12:00:00.000Z');

const finished = (index: number, overrides: Partial<RunRecord> = {}) =>
  makeRun({
    id: `run-${index}`,
    finishedAt: new Date(NOW - (20 - index) * 60_000).toISOString(),
    ...overrides,
  });

const card = (runs: readonly RunRecord[], nextCheckAt: string | null | undefined = undefined) =>
  cardOf({
    runs,
    context: {
      now: NOW,
      watch: nextCheckAt === undefined ? null : { nextCheckAt },
      timeZone: 'UTC',
    },
  });

describe('cardOf', () => {
  it('reads Running with how many agents and their phases', () => {
    const runs = [
      makeRun({ id: 'a', status: 'running', finishedAt: null, phase: 'checking' }),
      makeRun({ id: 'b', status: 'running', finishedAt: null, phase: 'working' }),
      makeRun({ id: 'c', status: 'queued', finishedAt: null }),
    ];
    expect(card(runs)).toEqual({
      state: 'running',
      line: '2 agents · working, checking · 1 queued',
    });
  });

  it('reads Queued when runs only wait', () => {
    const runs = [makeRun({ status: 'queued', startedAt: null, finishedAt: null })];
    expect(card(runs)).toEqual({ state: 'queued', line: '1 queued' });
  });

  it('reads Paused until the earliest resume', () => {
    const runs = [
      makeRun({ id: 'a', status: 'paused', finishedAt: null, resumesAt: '2026-12-07T19:00:00Z' }),
      makeRun({ id: 'b', status: 'paused', finishedAt: null, resumesAt: '2026-12-07T18:00:00Z' }),
    ];
    expect(card(runs)).toEqual({ state: 'paused', line: 'until 18:00' });
  });

  it('reads Paused until the limit resets without a resume time', () => {
    const runs = [makeRun({ status: 'paused', finishedAt: null, resumesAt: null })];
    expect(card(runs).line).toBe('until the plan limit resets');
  });

  it.each([
    ['2026-12-07T12:04:00.000Z', 'next check in 4m'],
    ['2026-12-07T12:00:20.000Z', 'next check in 1m'],
    ['2026-12-07T14:30:00.000Z', 'next check in 2h'],
    ['2026-12-07T11:59:00.000Z', 'checking now'],
    [null, 'watching for ready issues'],
  ])('reads Watching with a check at %s', (nextCheckAt, line) => {
    expect(card([finished(1)], nextCheckAt)).toEqual({ state: 'watching', line });
  });

  it('reads Needs you with its runs and distinct causes', () => {
    const failed = (id: string, error: string) =>
      makeRun({ id, name: `${id}.md`, status: 'failed', error });
    const runs = [
      failed('a', 'npm test failed in /tmp/a'),
      failed('b', 'npm test failed in /tmp/b'),
      failed('c', 'gh: auth required'),
      makeRun({ id: 'd', name: 'd.md', status: 'stopped', error: null }),
    ];
    expect(card(runs)).toEqual({ state: 'attention', line: '4 runs, 3 causes' });
  });

  it('reads Idle with the latest finished run', () => {
    const runs = [
      finished(1, { finishedAt: '2026-12-07T10:00:00.000Z' }),
      finished(2, {
        issue: { number: 84, title: 'Rail' },
        batch: { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null },
        finishedAt: '2026-12-07T11:00:00.000Z',
      }),
    ];
    expect(card(runs)).toEqual({ state: 'idle', line: '#84 merged · 1h ago' });
  });

  it('reads Idle with no runs yet', () => {
    expect(card([])).toEqual({ state: 'idle', line: 'no runs yet' });
  });
});

describe('outcomeStrip', () => {
  it('gives the last 12 finished runs, oldest first, as outcomes', () => {
    const runs = Array.from({ length: 14 }, (_, index) => finished(index));
    expect(outcomeStrip(runs)).toHaveLength(12);
    expect(outcomeStrip([...runs.slice(0, 1), makeRun({ status: 'running' })])).toEqual([
      { runId: 'run-0', outcome: 'done' },
    ]);
  });

  it('tells merged, done, needs attention and stopped apart', () => {
    const merge = { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null };
    const runs = [
      finished(1, { batch: merge }),
      finished(2),
      finished(3, { status: 'failed' }),
      finished(4, { status: 'incomplete' }),
      finished(5, { status: 'stopped' }),
    ];
    expect(outcomeStrip(runs).map(({ outcome }) => outcome)).toEqual([
      'merged',
      'done',
      'attention',
      'attention',
      'stopped',
    ]);
  });
});

describe('badge', () => {
  it('takes two letters from the name', () => {
    expect(badgeLetters('corpore')).toBe('CO');
    expect(badgeLetters('work/my-app')).toBe('MA');
    expect(badgeLetters('x')).toBe('X');
  });

  it('picks the same theme color for a path every time', () => {
    expect(badgeColor('/code/api')).toBe(badgeColor('/code/api'));
    expect(BADGE_COLORS).toContain(badgeColor('/code/api'));
  });

  it('never paints a repo badge in Clay', () => {
    expect(BADGE_COLORS.join(' ')).not.toMatch(/primary|status-running/);
  });

  it('spreads paths over the palette', () => {
    const colors = new Set(['/a', '/b', '/c', '/d', '/e', '/f', '/g', '/h'].map(badgeColor));
    expect(colors.size).toBeGreaterThan(1);
  });
});
