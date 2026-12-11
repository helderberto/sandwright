import { makeRun } from '#/test-support';

import { phaseDetail, PHASE_LABELS, quietFor, waitText } from './run-progress.ts';

const now = Date.parse('2026-01-10T10:30:00.000Z');
const minutesAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

const working = makeRun({ status: 'running', finishedAt: null, phase: 'working' });

describe('phaseDetail', () => {
  it('gives the pass a working run is on', () => {
    expect(phaseDetail({ ...working, currentPass: 2, maxIterations: 10 })).toBe('pass 2 of 10');
  });

  it('gives what a waiting run waits for', () => {
    expect(
      phaseDetail({ ...working, phase: 'waiting', phaseDetail: 'Waiting for a check slot' }),
    ).toBe('Waiting for a check slot');
  });

  it('gives the check a checking run is on', () => {
    expect(phaseDetail({ ...working, phase: 'checking', phaseDetail: 'npm test, 2 of 3' })).toBe(
      'npm test, 2 of 3',
    );
  });

  it('gives the review round a reviewing run is on', () => {
    const changes = {
      round: 1,
      at: minutesAgo(5),
      verdict: 'changes' as const,
      findings: [{ file: 'a.ts', line: 1, problem: 'Off by one' }],
    };

    expect(phaseDetail({ ...working, phase: 'reviewing', reviews: [changes] })).toBe('round 2');
  });

  it('gives nothing while setting up', () => {
    expect(phaseDetail({ ...working, phase: 'setup', currentPass: null })).toBeNull();
  });

  it('gives the pass of a running run recorded before phases were', () => {
    expect(phaseDetail({ ...working, phase: null, currentPass: 1, maxIterations: 5 })).toBe(
      'pass 1 of 5',
    );
  });
});

describe('PHASE_LABELS', () => {
  it('names each phase', () => {
    expect(PHASE_LABELS).toEqual({
      setup: 'Setting up',
      working: 'Working',
      checking: 'Checking',
      reviewing: 'Reviewing',
      waiting: 'Waiting',
    });
  });
});

describe('quietFor', () => {
  it('says nothing while the agent printed in the last 5 minutes', () => {
    expect(quietFor({ run: { ...working, lastActivityAt: minutesAgo(4) }, now })).toBeNull();
  });

  it('says how long the agent has been quiet past 5 minutes', () => {
    expect(quietFor({ run: { ...working, lastActivityAt: minutesAgo(7) }, now })).toEqual({
      text: 'quiet for 7m',
      warning: false,
    });
  });

  it('warns past half the idle limit', () => {
    expect(quietFor({ run: { ...working, lastActivityAt: minutesAgo(16) }, now })).toEqual({
      text: 'quiet for 16m, fails at 30m',
      warning: true,
    });
  });

  it.each([
    ['checking', { phase: 'checking' as const }],
    ['done', { status: 'done' as const }],
    ['with no activity recorded', { lastActivityAt: null }],
  ])('says nothing for a run %s', (_, change) => {
    expect(
      quietFor({ run: { ...working, lastActivityAt: minutesAgo(20), ...change }, now }),
    ).toBeNull();
  });
});

describe('waitText', () => {
  it('says a run waits for a slot in its batch', () => {
    expect(
      waitText(makeRun({ status: 'queued', waitingFor: { reason: 'parallel', limit: 2 } })),
    ).toBe('waiting for a slot (2 of 2 running in this batch)');
  });

  it('says a run waits for the machine cap', () => {
    expect(
      waitText(makeRun({ status: 'queued', waitingFor: { reason: 'machine', limit: 3 } })),
    ).toBe('waiting for the machine cap (3 of 3 agents)');
  });

  it('names the area a run waits for and the issue holding it', () => {
    expect(
      waitText(
        makeRun({
          status: 'queued',
          waitingFor: { reason: 'area', area: 'dashboard', holder: 119 },
        }),
      ),
    ).toBe('waits for area:dashboard (#119)');
  });

  it('names the area a run waits for and the pull request holding it', () => {
    expect(
      waitText(
        makeRun({
          status: 'queued',
          waitingFor: { reason: 'pull', area: 'dashboard', pull: 1010 },
        }),
      ),
    ).toBe('waits for area:dashboard (PR #1010)');
  });

  it('says a run waits for the preflight', () => {
    expect(waitText(makeRun({ status: 'queued', waitingFor: { reason: 'preflight' } }))).toBe(
      'checking the base branch first',
    );
  });

  it('says nothing for a run that waits for nothing, or has started', () => {
    expect(waitText(makeRun({ status: 'queued', waitingFor: null }))).toBeNull();
    expect(
      waitText(makeRun({ status: 'running', waitingFor: { reason: 'machine', limit: 3 } })),
    ).toBeNull();
  });
});
