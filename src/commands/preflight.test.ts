import type { Job } from '#/shared';
import { passesPreflight, preflightJob } from './preflight.ts';

const checks: readonly string[] = ['npm test'];
const job = {
  name: '64-a-batch',
  branch: 'sandwright/64-a-batch-20261208-0050',
  logPath: '/logs/64-a-batch-20261208-0050.log',
  repo: '/work/corpore',
  checks,
} as Job;

const stamp = '20261208-0050';
const failing = { command: 'npm test', output: 'line 1\nps: Operation not permitted\n' };

describe('preflightJob', () => {
  it('runs on its own branch, with its log beside the runs', () => {
    expect(preflightJob({ job, stamp })).toMatchObject({
      name: 'preflight',
      branch: 'sandwright/preflight-20261208-0050',
      logPath: expect.stringMatching(/^\/logs\/preflight-corpore-20261208-0050-[0-9a-f]{6}\.log$/),
      checks: ['npm test'],
    });
  });

  it('names the log apart for two repos or two batches in the same minute', () => {
    const other = { ...job, repo: '/work/grove' };
    const paths = [job, other, job].map((each) => preflightJob({ job: each, stamp }).logPath);

    expect(new Set(paths).size).toBe(3);
  });
});

describe('passesPreflight', () => {
  it('starts no runs when a check fails on the base branch, and names the check', async () => {
    const log = vi.fn();

    const passed = await passesPreflight({
      batch: { jobs: [job], stamp, skip: false },
      check: async () => failing,
      log,
    });

    expect(passed).toEqual({
      passed: false,
      failure: failing,
      logPath: expect.stringMatching(/preflight-corpore-20261208-0050-[0-9a-f]{6}\.log$/),
    });
    const output = log.mock.calls.map(([line]) => String(line)).join('\n');
    expect(output).toContain('`npm test` failed on the base branch, so no run started');
    expect(output).toContain('ps: Operation not permitted');
    expect(output).toContain('in the project or the sandbox, not in a task');
    expect(output).toContain('--skip-preflight');
    expect(output).toMatch(/\/logs\/preflight-corpore-20261208-0050-[0-9a-f]{6}\.log/);
  });

  it('checks the first job on its own branch', async () => {
    const check = vi.fn(async () => null);

    await passesPreflight({ batch: { jobs: [job], stamp, skip: false }, check, log: vi.fn() });

    expect(check).toHaveBeenCalledWith(
      expect.objectContaining({ branch: 'sandwright/preflight-20261208-0050', checks }),
    );
  });

  it('checks nothing for a batch with no jobs', async () => {
    const check = vi.fn(async () => failing);

    await expect(
      passesPreflight({ batch: { jobs: [], stamp, skip: false }, check, log: vi.fn() }),
    ).resolves.toEqual({ passed: true });
    expect(check).not.toHaveBeenCalled();
  });

  it('starts the runs when the checks pass', async () => {
    await expect(
      passesPreflight({
        batch: { jobs: [job], stamp, skip: false },
        check: async () => null,
        log: vi.fn(),
      }),
    ).resolves.toEqual({ passed: true });
  });

  it('starts the runs without checking with --skip-preflight', async () => {
    const check = vi.fn(async () => failing);

    await expect(
      passesPreflight({ batch: { jobs: [job], stamp, skip: true }, check, log: vi.fn() }),
    ).resolves.toEqual({ passed: true });
    expect(check).not.toHaveBeenCalled();
  });
});
