import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHostGit } from '#/exec';
import { gitEnv, it, runRecord } from '#/test-support';
import { keptRun } from './kept-branch.ts';

const run = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], {
    cwd,
    encoding: 'utf8',
    env: gitEnv({
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@t',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@t',
    }),
  });

const branch = 'sandwright/650-issue-650-20261205-0930';

const repoWithBranch = ({ tempDir, commits }: { tempDir: string; commits: number }) => {
  const repo = join(tempDir, 'app');
  mkdirSync(repo);
  run(repo, ['init', '-q', '-b', 'main']);
  run(repo, ['commit', '-q', '--allow-empty', '-m', 'first']);
  run(repo, ['branch', branch]);
  Array.from({ length: commits }).forEach((_, index) => {
    run(repo, ['checkout', '-q', branch]);
    run(repo, ['commit', '-q', '--allow-empty', '-m', `work ${index}`]);
  });
  run(repo, ['checkout', '-q', 'main']);
  return repo;
};

const interrupted = (repo: string) =>
  runRecord({
    repo,
    branch,
    issue: { number: 650, title: 'Issue 650' },
    status: 'interrupted',
    commits: null,
  });

describe('keptRun, in a real repo', () => {
  it('keeps an interrupted run whose branch has commits ahead of the base', async ({ tempDir }) => {
    const repo = repoWithBranch({ tempDir, commits: 2 });
    const record = interrupted(repo);

    const found = await keptRun({
      git: createHostGit(repo),
      records: [record],
      repo,
      issue: 650,
    });

    expect(found?.id).toBe(record.id);
  });

  it('does not keep a branch with no commits ahead of the base', async ({ tempDir }) => {
    const repo = repoWithBranch({ tempDir, commits: 0 });

    const found = await keptRun({
      git: createHostGit(repo),
      records: [interrupted(repo)],
      repo,
      issue: 650,
    });

    expect(found).toBeNull();
  });
});
