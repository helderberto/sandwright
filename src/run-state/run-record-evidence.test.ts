import { finishedRecord, queuedRecord, startedRecord } from './run-record.ts';

const job: Parameters<typeof queuedRecord>[0]['job'] = {
  name: 'fix-login',
  repo: '/home/me/app',
  branch: 'sandwright/fix-login-20261205-0930',
  brief: '/home/me/app/.sandwright/briefs/fix-login.md',
  agent: 'codex',
  model: 'claude-opus-5-5',
  sandbox: 'sandwright',
  maxIterations: 10,
  issue: null,
  logPath: '/home/me/.local/state/sandwright/logs/fix-login-20261205-0930.log',
  review: false,
  reviewModel: 'claude-opus-5-5',
};

const RUN = {
  batchId: '20261205-0930',
  pid: 4242,
  now: '2026-12-05T09:30:00.000Z',
  base: { branch: 'main', sha: 'abc123' },
  batch: { position: 2, size: 8, merge: false, budgetEndsAt: null, budget: null },
  lineage: null,
  resume: null,
  origin: 'brief',
} as const;

const running = startedRecord({
  record: queuedRecord({ job, run: RUN }),
  now: '2026-12-05T09:31:00.000Z',
});

describe('finishedRecord, evidence', () => {
  const finish = (outcome: Parameters<typeof finishedRecord>[0]['outcome']) =>
    finishedRecord({ record: running, outcome, aborted: false, now: '2026-12-05T10:00:00.000Z' });

  it('lists the screenshots the run kept', () => {
    const evidence = [{ name: 'light-360-home.png' }];

    expect(finish({ commits: 1, completed: true, evidence })).toMatchObject({ evidence });
  });

  it('has none without screenshots', () => {
    expect(finish({ commits: 1, completed: true })).not.toHaveProperty('evidence');
  });
});
