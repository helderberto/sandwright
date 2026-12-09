import { queuedRecord } from './run-record.ts';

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
  base: null,
  batch: null,
  lineage: null,
  resume: null,
  origin: 'brief',
} as const;

describe('queuedRecord prefix', () => {
  it('keeps the prefix the job was planned under', () => {
    expect(queuedRecord({ job: { ...job, branchPrefix: 'ai/' }, run: RUN }).branchPrefix).toBe(
      'ai/',
    );
  });

  it('writes none for a job without one', () => {
    expect(queuedRecord({ job, run: RUN })).not.toHaveProperty('branchPrefix');
  });
});
