import { withoutRepoGitEnv } from '#/shared';

// The env for a test's git: process.env without what a git hook sets, plus the extras.
export const gitEnv = (extra: Readonly<Record<string, string>> = {}) => ({
  ...withoutRepoGitEnv(process.env),
  ...extra,
});
