import { gitEnv } from './git-env.ts';

describe('gitEnv', () => {
  it('drops the variables a git hook sets and keeps the rest', () => {
    vi.stubEnv('GIT_DIR', '/repo/.git');
    vi.stubEnv('GIT_WORK_TREE', '/repo');
    vi.stubEnv('GIT_INDEX_FILE', '/repo/.git/index');
    vi.stubEnv('SANDWRIGHT_KEPT', 'yes');

    const env = gitEnv();

    expect(env).not.toHaveProperty('GIT_DIR');
    expect(env).not.toHaveProperty('GIT_WORK_TREE');
    expect(env).not.toHaveProperty('GIT_INDEX_FILE');
    expect(env.SANDWRIGHT_KEPT).toBe('yes');
  });

  it('adds the extra variables on top', () => {
    expect(gitEnv({ GIT_AUTHOR_NAME: 't' }).GIT_AUTHOR_NAME).toBe('t');
  });
});
