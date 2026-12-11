import { shortRunId } from '#/shared';

import { makeRun } from '#/test-support';

import {
  attentionCount,
  kindsOf,
  coalesce,
  diffRuns,
  documentTitle,
  isSoundOn,
  parseSwitch,
  type RunEvent,
} from './notify';

describe('diffRuns', () => {
  it('emits nothing on the first load', () => {
    expect(diffRuns({ previous: null, next: [makeRun({ status: 'failed' })] })).toEqual([]);
  });

  it('emits attention when a run enters a status that needs attention', () => {
    const before = makeRun({ id: 'a', status: 'running' });
    const after = makeRun({ id: 'a', status: 'failed' });

    expect(diffRuns({ previous: [before], next: [after] })).toEqual([
      { kind: 'attention', run: after },
    ]);
  });

  it('emits finished when a run becomes done', () => {
    const after = makeRun({ id: 'a', status: 'done' });

    expect(
      diffRuns({ previous: [makeRun({ id: 'a', status: 'running' })], next: [after] }),
    ).toEqual([{ kind: 'finished', run: after }]);
  });

  it('ignores runs whose status did not change', () => {
    const run = makeRun({ id: 'a', status: 'failed' });

    expect(diffRuns({ previous: [run], next: [{ ...run, commits: 4 }] })).toEqual([]);
  });

  it('ignores moves between active statuses and runs it never saw before', () => {
    const previous = [makeRun({ id: 'a', status: 'queued' })];
    const next = [makeRun({ id: 'a', status: 'running' }), makeRun({ id: 'b', status: 'failed' })];

    expect(diffRuns({ previous, next })).toEqual([]);
  });
});

describe('coalesce', () => {
  const batch = (overrides: Parameters<typeof makeRun>[0]) =>
    makeRun({ batchId: '20261205-0930', ...overrides });

  it('turns each event into a notification tagged with its run', () => {
    const run = batch({
      id: 'r6',
      status: 'failed',
      issue: { number: 655, title: 'CSV export' },
      error: 'Sandbox exited with code 137\n  at stack',
    });
    const runs = [run, batch({ id: 'r7', status: 'running' })];

    expect(coalesce({ events: [{ kind: 'attention', run }], runs })).toEqual([
      {
        tag: 'run-r6',
        title: `#655 CSV export failed · ${shortRunId('r6')}`,
        body: 'Sandbox exited with code 137',
        runId: 'r6',
        attention: true,
        step: 'retry',
        triage: false,
      },
    ]);
  });

  it('names the commits and the pull request of a finished run', () => {
    const run = batch({ id: 'r5', status: 'done', commits: 5, prUrl: 'https://example.com/pr/1' });
    const runs = [run, batch({ id: 'r7', status: 'running' })];

    expect(coalesce({ events: [{ kind: 'finished', run }], runs })[0]).toMatchObject({
      title: `dark-mode.md finished · ${shortRunId('r5')}`,
      body: '5 commits · pull request opened',
      attention: false,
    });
  });

  it('says so when a run that needs attention has no error', () => {
    const run = batch({ id: 'r8', status: 'stopped', error: null });

    expect(
      coalesce({
        events: [{ kind: 'attention', run }],
        runs: [run, batch({ id: 'x', status: 'running' })],
      })[0]?.body,
    ).toBe('The run stopped.');
  });

  it('carries the recommended step of a run that needs you, when the run allows it', () => {
    const others = [batch({ id: 'x', status: 'running' })];
    const blocked = batch({ id: 'b', status: 'blocked', allowedActions: ['continue'] });
    const failed = batch({ id: 'f', status: 'failed', allowedActions: ['discard'] });
    const done = batch({ id: 'd', status: 'done', allowedActions: ['retry'] });
    const step = (run: RunEvent['run'], kind: RunEvent['kind']) =>
      coalesce({ events: [{ kind, run }], runs: [run, ...others] })[0]?.step;

    expect(step(blocked, 'attention')).toBe('continue');
    expect(step(failed, 'attention')).toBeNull();
    expect(step(done, 'finished')).toBeNull();
  });

  it('sums up a batch that finished with several runs landing together', () => {
    const done = batch({ id: 'a', status: 'done' });
    const failed = batch({ id: 'c', status: 'failed' });
    const runs = [done, batch({ id: 'b', status: 'done' }), failed];
    const events: readonly RunEvent[] = [
      { kind: 'finished', run: done },
      { kind: 'attention', run: failed },
    ];

    expect(coalesce({ events, runs })).toEqual([
      {
        tag: 'batch-20261205-0930',
        title: 'Batch 20261205-0930 finished',
        body: '2 of 3 runs finished · 1 needs attention',
        runId: null,
        attention: true,
        step: null,
        triage: false,
      },
    ]);
  });

  it('keeps a lone event as its own notification even when it ends the batch', () => {
    const last = batch({ id: 'b', status: 'done' });
    const runs = [batch({ id: 'a', status: 'done' }), last];

    expect(coalesce({ events: [{ kind: 'finished', run: last }], runs })[0]?.tag).toBe('run-b');
  });
});

describe('attentionCount', () => {
  it('counts the runs that need attention', () => {
    expect(attentionCount([makeRun({ status: 'failed' }), makeRun({ status: 'done' })])).toBe(1);
  });

  it('leaves resolved runs out', () => {
    const resolved = makeRun({ status: 'failed', resolvedAt: '2026-01-10T11:00:00.000Z' });

    expect(attentionCount([resolved])).toBe(0);
  });
});

describe('documentTitle', () => {
  it('prefixes the count of runs that need attention', () => {
    expect(documentTitle(2)).toBe('(2) sandwright');
    expect(documentTitle(0)).toBe('sandwright');
  });
});

describe('parseSwitch', () => {
  it('reads on and off, and nothing else', () => {
    expect(parseSwitch('on')).toBe(true);
    expect(parseSwitch('off')).toBe(false);
    expect(parseSwitch(null)).toBeNull();
    expect(parseSwitch('maybe')).toBeNull();
  });
});

describe('kindsOf', () => {
  const notification = { tag: 't', title: 'x', body: '', step: null, triage: false };

  it('counts the grouped notice of runs needing you as attention only', () => {
    expect(kindsOf({ ...notification, runId: null, attention: true, triage: true })).toEqual([
      'attention',
    ]);
  });

  it('counts a run needing attention as attention', () => {
    expect(kindsOf({ ...notification, runId: 'r1', attention: true })).toEqual(['attention']);
  });

  it('counts a finished run and a batch summary as batches', () => {
    expect(kindsOf({ ...notification, runId: 'r1', attention: false })).toEqual(['batches']);
    expect(kindsOf({ ...notification, runId: null, attention: false })).toEqual(['batches']);
  });

  it('counts a batch summary of runs needing attention as both', () => {
    expect(kindsOf({ ...notification, runId: null, attention: true })).toEqual([
      'attention',
      'batches',
    ]);
  });
});

describe('isSoundOn', () => {
  it('keeps a stored choice', () => {
    expect(isSoundOn({ stored: false, notificationsOn: true })).toBe(false);
    expect(isSoundOn({ stored: true, notificationsOn: false })).toBe(true);
  });

  it('defaults to on once notifications are on, off otherwise', () => {
    expect(isSoundOn({ stored: null, notificationsOn: true })).toBe(true);
    expect(isSoundOn({ stored: null, notificationsOn: false })).toBe(false);
  });
});
