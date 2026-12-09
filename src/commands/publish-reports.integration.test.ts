import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHostGit } from '#/exec';
import { updateWithMain } from '#/merge';
import { gitEnv, it } from '#/test-support';
import { publishReports } from './publish-reports.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: gitEnv(AUTHOR) });

const branchOf = (n: number) => `sandwright/${n}-s1`;

// A clone of a bare origin, with two runs' branches that rewrote the same line of the README.
const repoWithTwoRuns = (tempDir: string) => {
  const origin = join(tempDir, 'origin.git');
  const seed = join(tempDir, 'seed');
  mkdirSync(seed);
  git(seed, ['init', '-q', '-b', 'main']);
  writeFileSync(join(seed, 'README.md'), 'start\n');
  git(seed, ['add', '.']);
  git(seed, ['commit', '-q', '-m', 'start']);
  git(tempDir, ['clone', '-q', '--bare', seed, origin]);
  const repo = join(tempDir, 'app');
  git(tempDir, ['clone', '-q', origin, repo]);
  [1, 2].forEach((n) => {
    git(repo, ['checkout', '-q', '-b', branchOf(n), 'main']);
    writeFileSync(join(repo, 'README.md'), `from run ${n}\n`);
    git(repo, ['commit', '-q', '-am', `run ${n}`]);
  });
  git(repo, ['checkout', '-q', 'main']);
  return { origin, repo };
};

// The sandbox refuses git push, so origin fetches from the clone instead: fast-forward only.
const pushTo =
  ({ origin, repo }: { origin: string; repo: string }) =>
  (refspec: string) =>
    git(origin, ['fetch', '-q', repo, refspec]);

// gh, with a merge that lands the pull request's branch on origin's main.
const fakeGh = (push: (refspec: string) => string) => async (args: readonly string[]) => {
  if (args[1] === 'create') {
    return `https://github.com/me/app/pull/${args[args.indexOf('--head') + 1]}\n`;
  }
  if (args[1] === 'merge') {
    const branch = String(args[2]).replace('https://github.com/me/app/pull/', '');
    push(`${branch}:main`);
  }
  return '';
};

// The sandbox, as a worktree of the run's branch. fix plays the agent's one pass.
const updateIn =
  ({ tempDir, repo, fix }: { tempDir: string; repo: string; fix: (dir: string) => void }) =>
  async ({ job, base }: { job: { branch: string }; base: string }) => {
    const dir = join(tempDir, job.branch.replaceAll('/', '-'));
    git(repo, ['worktree', 'add', '-q', dir, job.branch]);
    const exec = async (command: string) => {
      const result = spawnSync('sh', ['-c', command], { cwd: dir, encoding: 'utf8' });
      return { exitCode: result.status ?? 1, output: `${result.stdout}${result.stderr}` };
    };
    await updateWithMain({
      session: { exec, fix: async () => fix(dir) },
      run: { base, checks: [] },
    });
  };

const land = ({
  origin,
  repo,
  update,
}: {
  origin: string;
  repo: string;
  update: ReturnType<typeof updateIn>;
}) => {
  const push = pushTo({ origin, repo });
  const hostGit = createHostGit(repo);
  // publishRun pushes the branch as git push origin <branch>.
  const git = async (args: readonly string[]) =>
    args[0] === 'push' ? push(`${args[2]}:${args[2]}`) : hostGit(args);
  return publishReports({
    reports: [1, 2].map((n) => ({
      job: {
        brief: '/p.md',
        branch: branchOf(n),
        issue: { number: n, title: `Run ${n}` },
        pull: null,
      },
      outcome: { commits: 1, completed: true },
    })),
    tools: { gh: fakeGh(push), git },
    secrets: [],
    labels: DEFAULT_LABEL_NAMES,
    settings: DEFAULT_SETTINGS,
    merge: true,
    update,
  });
};

describe('publishReports, two runs that edit the same line', () => {
  beforeEach(() => {
    Object.entries(AUTHOR).forEach(([key, value]) => vi.stubEnv(key, value));
  });

  it('merges both when the second run resolves the conflict in its one pass', async ({
    tempDir,
  }) => {
    const { origin, repo } = repoWithTwoRuns(tempDir);
    const resolve = (dir: string) => {
      spawnSync('git', ['merge', 'origin/main'], { cwd: dir });
      writeFileSync(join(dir, 'README.md'), 'from runs 1 and 2\n');
      git(dir, ['commit', '-q', '-am', 'merge main']);
    };

    const reports = await land({ origin, repo, update: updateIn({ tempDir, repo, fix: resolve }) });

    expect(reports.map(({ merge }) => merge)).toEqual(['merged', 'merged']);
    expect(git(origin, ['show', 'main:README.md'])).toBe('from runs 1 and 2\n');
  });

  it('leaves the second pull request open, with the reason, when the conflict stays', async ({
    tempDir,
  }) => {
    const { origin, repo } = repoWithTwoRuns(tempDir);

    const [first, second] = await land({
      origin,
      repo,
      update: updateIn({ tempDir, repo, fix: () => {} }),
    });

    expect(first?.merge).toBe('merged');
    expect(second?.pr).toBe(`https://github.com/me/app/pull/${branchOf(2)}`);
    expect(second?.merge).toEqual(
      new Error('origin/main moved, and the branch conflicts with it in README.md'),
    );
    expect(git(origin, ['show', 'main:README.md'])).toBe('from run 1\n');
  });
});
