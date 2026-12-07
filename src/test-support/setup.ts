import { checkNoTimersLeft } from './no-timers-left.ts';
import { repoGitEnvKeys } from './repo-git-env.ts';

// Run from a git hook, tests would otherwise commit, branch and configure the repo being pushed.
repoGitEnvKeys(process.env).forEach((key) => {
  Reflect.deleteProperty(process.env, key);
});

afterEach(() => {
  try {
    checkNoTimersLeft();
  } finally {
    vi.useRealTimers();
  }
});
