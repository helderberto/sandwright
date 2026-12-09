import { toAskOptions } from './sandcastle-asker.ts';

const job = {
  name: 'triage-12',
  repo: '/w/repo',
  brief: '',
  branch: 'sandwright/triage-12-s1',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  maxIterations: 10,
  logPath: '/logs/triage-12-s1.log',
  skillsDir: null,
  claudeHome: '/home/me/.cache/sandwright/claude-home',
  toolchainMounts: [],
  setup: [],
  checks: [],
  copyToWorktree: [],
  env: {},
  sandbox: 'seatbelt',
  promptArgs: {},
  issue: null,
  pull: null,
  review: false,
  reviewModel: 'claude-opus-5-5',
  failFirst: null,
} as const;

describe('toAskOptions', () => {
  it('sends the prompt as it is, for one pass, on a throwaway branch', () => {
    const options = toAskOptions({ job, prompt: 'Judge {{THIS}}' });

    expect(options).toMatchObject({
      cwd: '/w/repo',
      prompt: 'Judge {{THIS}}',
      maxIterations: 1,
      branchStrategy: { type: 'branch', branch: 'sandwright/triage-12-s1' },
      logging: { type: 'file', path: '/logs/triage-12-s1.log' },
    });
    expect(options).not.toHaveProperty('promptFile');
    expect(options).not.toHaveProperty('promptArgs');
  });
});
