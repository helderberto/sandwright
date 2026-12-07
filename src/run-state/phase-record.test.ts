import { runRecord } from '#/test-support';
import { checkDetail, enteredPhase, withActivity } from './phase-record.ts';

const running = runRecord({ status: 'running', finishedAt: null });

describe('enteredPhase', () => {
  it('records the phase, when it began, and adds it to the timeline', () => {
    const now = '2026-12-05T09:31:00.000Z';

    expect(enteredPhase({ record: running, entry: { phase: 'setup', detail: null }, now })).toEqual(
      {
        ...running,
        phase: 'setup',
        phaseSince: now,
        phaseDetail: null,
        timeline: [{ phase: 'setup', since: now }],
        lastActivityAt: now,
      },
    );
  });

  it('clears the last activity when the phase changes', () => {
    const working = { ...running, phase: 'working' as const, activity: 'Editing src/a.ts' };

    expect(
      enteredPhase({
        record: working,
        entry: { phase: 'checking', detail: 'npm test, 1 of 2' },
        now: 'x',
      }),
    ).toMatchObject({ phase: 'checking', phaseDetail: 'npm test, 1 of 2', activity: null });
  });

  it('keeps the phase start and timeline when only the detail moves', () => {
    const checking = enteredPhase({
      record: running,
      entry: { phase: 'checking', detail: 'npm test, 1 of 2' },
      now: '2026-12-05T09:40:00.000Z',
    });

    const next = enteredPhase({
      record: checking,
      entry: { phase: 'checking', detail: 'npm run lint, 2 of 2' },
      now: '2026-12-05T09:42:00.000Z',
    });

    expect(next).toMatchObject({
      phaseSince: '2026-12-05T09:40:00.000Z',
      phaseDetail: 'npm run lint, 2 of 2',
      timeline: [{ phase: 'checking', since: '2026-12-05T09:40:00.000Z' }],
      lastActivityAt: '2026-12-05T09:42:00.000Z',
    });
  });
});

describe('withActivity', () => {
  it('records when the agent printed and its latest step', () => {
    expect(withActivity({ record: running, text: 'Running npm test', now: 't1' })).toMatchObject({
      lastActivityAt: 't1',
      activity: 'Running npm test',
    });
  });

  it('keeps the latest step when a line names none', () => {
    const active = { ...running, activity: 'Editing src/a.ts' };

    expect(withActivity({ record: active, text: null, now: 't2' })).toMatchObject({
      lastActivityAt: 't2',
      activity: 'Editing src/a.ts',
    });
  });
});

describe('checkDetail', () => {
  it('names the check and its place', () => {
    expect(checkDetail({ command: 'npm test', number: 2, total: 3 })).toBe('npm test, 2 of 3');
  });
});
