import type { Exec } from '#/exec';
import { stdout } from './stdout.ts';
import { quote, type Shell } from './tests-on-base.ts';

// git run in the run's worktree inside the sandbox, as the host's git runs on the host.
export const sandboxGit =
  (shell: Shell): Exec =>
  (args) =>
    stdout(shell(`git ${args.map(quote).join(' ')}`));
