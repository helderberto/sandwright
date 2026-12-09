import { repoGitEnvKeys, withoutRepoGitEnv } from './repo-git-env.ts';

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

describe('withoutRepoGitEnv', () => {
  it('removes the repo variables and keeps the others', () => {
    const env = { GIT_DIR: '/r/.git', GIT_WORK_TREE: '/r', GIT_INDEX_FILE: '/i', HOME: '/h' };

    expect(withoutRepoGitEnv(env)).toEqual({ HOME: '/h' });
  });
});
