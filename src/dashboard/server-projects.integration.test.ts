import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { join } from 'node:path';
import { writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

const projects = (port: number) =>
  new Promise<unknown>((resolve, reject) => {
    get(
      { host: '127.0.0.1', port, path: '/api/projects', headers: { host: `localhost:${port}` } },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))));
      },
    ).on('error', reject);
  });

const repoWith = async ({ dir, remote }: { dir: string; remote: string | null }) => {
  await mkdir(dir, { recursive: true });
  execFileSync('git', ['init', '-q', dir]);
  if (remote !== null) {
    execFileSync('git', ['-C', dir, 'remote', 'add', 'origin', remote]);
  }
  return dir;
};

describe('dashboard projects', () => {
  it("links each repo's agent-ready issues from its GitHub remote, and gives its run defaults", async ({
    tempDir,
  }) => {
    const runsDir = join(tempDir, 'runs');
    const github = await repoWith({
      dir: join(tempDir, 'corpore'),
      remote: 'git@github.com:acme/corpore.git',
    });
    const gitlab = await repoWith({
      dir: join(tempDir, 'mensa'),
      remote: 'git@gitlab.com:acme/mensa.git',
    });
    const local = await repoWith({ dir: join(tempDir, 'domus'), remote: null });
    await mkdir(join(github, '.sandwright'));
    await writeFile(
      join(github, '.sandwright', 'config.json'),
      JSON.stringify({ defaults: { parallel: 3, merge: true } }),
    );
    await mkdir(join(gitlab, '.sandwright'));
    await writeFile(join(gitlab, '.sandwright', 'config.json'), '{ not json');
    await Promise.all(
      [github, github, gitlab, local].map((repo, index) =>
        writeRunRecord({ dir: runsDir, record: runRecord({ id: `sandwright-${index}`, repo }) }),
      ),
    );
    const dashboard = await startDashboard({
      port: 0,
      version: '9.9.9',
      runsDir,
      logsDir: join(tempDir, 'logs'),
      controlDir: join(tempDir, 'control'),
      distDir: join(tempDir, 'dist'),
    });
    onTestFinished(() => dashboard.close());

    expect(await projects(dashboard.port)).toEqual({
      projects: expect.arrayContaining([
        {
          repo: github,
          readyIssuesUrl:
            'https://github.com/acme/corpore/issues?q=is%3Aissue+is%3Aopen+label%3Aagent-ready',
          defaults: { parallel: 3, merge: true },
        },
        { repo: gitlab, readyIssuesUrl: null, defaults: null },
        { repo: local, readyIssuesUrl: null, defaults: {} },
      ]),
    });
    expect(((await projects(dashboard.port)) as { projects: unknown[] }).projects).toHaveLength(3);
  });
});
