import { repoGitEnvKeys } from './repo-git-env.ts';

describe('repoGitEnvKeys', () => {
  it('names the variables that point git at a repo, as a hook sets them', () => {
    const env = { GIT_DIR: '/repo/.git', GIT_INDEX_FILE: '/repo/.git/index', HOME: '/home/me' };

    expect(repoGitEnvKeys(env)).toEqual(['GIT_DIR', 'GIT_INDEX_FILE']);
  });

  it('leaves identity and editor settings alone', () => {
    const env = { GIT_AUTHOR_NAME: 'me', GIT_EDITOR: 'vim' };

    expect(repoGitEnvKeys(env)).toEqual([]);
  });
});

describe('the test setup', () => {
  it('clears them, so a git command in a temp repo stays in that repo', () => {
    expect(repoGitEnvKeys(process.env)).toEqual([]);
  });
});
