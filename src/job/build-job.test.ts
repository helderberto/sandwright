import { branchFor, buildJob } from './build-job.js';

describe('branchFor', () => {
  it('names the branch after the brief file and a stamp', () => {
    expect(branchFor({ brief: '/w/briefs/Deep Ocean.md', stamp: '20261203-1015' })).toBe(
      'sandwright/deep-ocean-20261203-1015',
    );
  });
});

describe('buildJob', () => {
  it("describes one brief's run, including which sandbox to use", () => {
    const plan = {
      repo: '/w/repo',
      maxIterations: 4,
      model: 'claude-opus-5-5',
      budgetMs: 1000,
      parallel: 1,
      briefs: [],
      setup: ['npm ci'],
      sandbox: 'seatbelt',
    } as const;
    const paths = { skillsDir: '/s', claudeHome: '/h', logsDir: '/logs' };

    expect(buildJob({ plan, brief: '/w/briefs/a.md', stamp: 's1', paths })).toEqual({
      name: 'a',
      repo: '/w/repo',
      brief: '/w/briefs/a.md',
      branch: 'sandwright/a-s1',
      model: 'claude-opus-5-5',
      maxIterations: 4,
      logPath: '/logs/a-s1.log',
      skillsDir: '/s',
      claudeHome: '/h',
      setup: ['npm ci'],
      sandbox: 'seatbelt',
    });
  });
});
