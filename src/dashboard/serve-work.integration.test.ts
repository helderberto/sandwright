import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { join } from 'node:path';
import { writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};

const SECRET = 'plain-looking-value-123';

const request = ({ port, path }: { port: number; path: string }) =>
  new Promise<{ status: number; body: string }>((resolve, reject) => {
    get({ host: '127.0.0.1', port, path, headers: { host: `localhost:${port}` } }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }),
      );
    }).on('error', reject);
  });

// A repo on main, with a run branch two commits ahead of the commit it started from.
const makeRepo = async (repo: string) => {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: repo, encoding: 'utf8', env: { ...process.env, ...AUTHOR } });
  await mkdir(repo, { recursive: true });
  git('init', '-q', '-b', 'main');
  await writeFile(join(repo, 'a.txt'), 'one\n');
  git('add', '.');
  git('commit', '-qm', 'base');
  const sha = git('rev-parse', 'HEAD').trim();
  git('switch', '-qc', 'sandwright/fix-login-s1');
  await writeFile(join(repo, 'a.txt'), 'one\ntwo\nthree\n');
  git('commit', '-qam', 'feat: two lines');
  await writeFile(join(repo, 'b.txt'), 'b\n');
  git('add', '.');
  git('commit', '-qm', `fix: drop ${SECRET}`);
  git('switch', '-q', 'main');
  return sha;
};

const setup = async (tempDir: string) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
  };
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    readSecrets: () => [SECRET],
    ...dirs,
  });
  onTestFinished(() => dashboard.close());
  return { ...dirs, port: dashboard.port };
};

describe('dashboard server work', () => {
  it("summarizes a run's commits and changes against its base, masked", async ({ tempDir }) => {
    const repo = join(tempDir, 'repo');
    const sha = await makeRepo(repo);
    const { port, runsDir } = await setup(tempDir);
    const run = runRecord({
      repo,
      branch: 'sandwright/fix-login-s1',
      base: { branch: 'main', sha },
    });
    await writeRunRecord({ dir: runsDir, record: run });

    const reply = await request({ port, path: `/api/runs/${run.id}/work` });

    expect(reply.status).toBe(200);
    expect(JSON.parse(reply.body)).toEqual({
      work: {
        baseBranch: 'main',
        commits: [
          { sha: expect.any(String), subject: 'feat: two lines' },
          { sha: expect.any(String), subject: 'fix: drop ***' },
        ],
        files: 2,
        added: 3,
        removed: 0,
      },
    });
  });

  it('has no work for a run recorded without a base', async ({ tempDir }) => {
    const { port, runsDir } = await setup(tempDir);
    const run = runRecord({ base: null });
    await writeRunRecord({ dir: runsDir, record: run });

    const reply = await request({ port, path: `/api/runs/${run.id}/work` });

    expect(JSON.parse(reply.body)).toEqual({ work: null });
  });

  it('finds no work for an unknown run', async ({ tempDir }) => {
    const { port } = await setup(tempDir);

    expect((await request({ port, path: '/api/runs/unknown/work' })).status).toBe(404);
  });
});
