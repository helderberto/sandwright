import { guardedChange } from '#/merge';
import { sandboxGit } from './sandbox-git.ts';
import type { Shell } from './tests-on-base.ts';

// What the run's branch changed since `base` that the agent may not, read in the sandbox.
export const guardedInSandbox = ({ exec, base }: { exec: Shell; base: string }) =>
  guardedChange({ git: sandboxGit(exec), base, branch: 'HEAD' });
