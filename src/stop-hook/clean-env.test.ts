import { withoutGitVars } from './clean-env.ts';

describe('withoutGitVars', () => {
  it("drops the variables that point git at another repo, and keeps sandwright's no-push config", () => {
    expect(
      withoutGitVars({
        GIT_DIR: '/x/.git',
        GIT_WORK_TREE: '/x',
        GIT_INDEX_FILE: '/x/.git/index',
        GIT_COMMON_DIR: '/x/.git',
        GIT_OBJECT_DIRECTORY: '/x/.git/objects',
        GIT_ALTERNATE_OBJECT_DIRECTORIES: '/y',
        GIT_IMPLICIT_WORK_TREE: '1',
        GIT_PREFIX: 'src/',
        GIT_CONFIG_COUNT: '1',
        PATH: '/bin',
      }),
    ).toEqual({ GIT_CONFIG_COUNT: '1', PATH: '/bin' });
  });
});
