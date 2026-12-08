import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { join } from 'node:path';
import { readRunRecord, writeRunRecord } from '#/run-state';
import type { RunRecord } from '#/shared';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const send = ({
  port,
  path,
  headers,
  body = null,
}: {
  port: number;
  path: string;
  headers: Readonly<Record<string, string>>;
  body?: string | null;
}) =>
  new Promise<{ status: number; text: string }>((resolve, reject) => {
    const method = body === null ? 'GET' : 'POST';
    const req = httpRequest({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => {
        resolve({ status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString('utf8') });
      });
    });
    req.on('error', reject);
    req.end(body ?? undefined);
  });

const setup = async ({
  tempDir,
  lan = false,
  publishRun,
}: {
  tempDir: string;
  lan?: boolean;
  publishRun?: (record: RunRecord) => Promise<string>;
}) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
  };
  await mkdir(dirs.distDir, { recursive: true });
  await writeFile(join(dirs.distDir, 'index.html'), '<html><head></head></html>');
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    ...dirs,
    lan: lan
      ? {
          hostnames: ['localhost', '127.0.0.1', 'my-mac.local'],
          devices: {
            devicesFile: join(tempDir, 'devices.json'),
            pairingFile: join(tempDir, 'pairing.json'),
          },
        }
      : null,
    publishRun,
  });
  onTestFinished(() => dashboard.close());
  const { port } = dashboard;
  // In LAN mode, the request comes from another device, by the machine's LAN name.
  const host = lan ? `my-mac.local:${port}` : `localhost:${port}`;
  const page = await send({ port, path: '/', headers: { host } });
  const csrf = /name="sandwright-csrf" content="([^"]+)"/.exec(page.text)?.[1] ?? '';
  const headers = {
    host,
    origin: `http://${host}`,
    'content-type': 'application/json',
    'x-sandwright-csrf': csrf,
  };
  const post = async (path: string, body = '{}') => {
    const reply = await send({ port, path, headers, body });
    return { status: reply.status, json: JSON.parse(reply.text) as unknown };
  };
  const save = (record: RunRecord) => writeRunRecord({ dir: dirs.runsDir, record });
  return { ...dirs, post, save };
};

const branch = 'sandwright/fix-login-20261205-0930';

// A repo whose stopped run left a branch one commit ahead of main.
const makeRepo = (repo: string) => {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: repo, encoding: 'utf8', env: { ...process.env, ...AUTHOR } });
  execFileSync('mkdir', ['-p', repo]);
  git('init', '-q', '-b', 'main');
  git('commit', '-q', '--allow-empty', '-m', 'first');
  git('switch', '-qc', branch);
  git('commit', '-q', '--allow-empty', '-m', 'Add login');
  git('switch', '-q', 'main');
  return git;
};

const id = runRecord().id;

describe('dashboard run action routes', () => {
  it('approves a run whose review did not pass: publishes it, and resolves it', async ({
    tempDir,
  }) => {
    const pr = 'https://github.com/me/app/pull/7';
    const publishRun = vi.fn(async () => pr);
    const { runsDir, post, save } = await setup({ tempDir, publishRun });
    await save(
      runRecord({
        status: 'incomplete',
        error: 'Review not passed',
        issue: { number: 41, title: 'Fix login' },
      }),
    );

    const reply = await post(`/api/runs/${id}/approve`);

    expect(reply.status).toBe(200);
    expect(publishRun).toHaveBeenCalledWith(expect.objectContaining({ id }));
    expect(await readRunRecord({ dir: runsDir, id })).toMatchObject({
      prUrl: pr,
      resolvedReason: 'Approved anyway',
    });
  });

  it('stops a running run with a control request', async ({ tempDir }) => {
    const { controlDir, post, save } = await setup({ tempDir });
    await save(runRecord({ status: 'running', pid: process.pid }));

    const reply = await post(`/api/runs/${id}/stop`);

    expect(reply.status).toBe(200);
    expect(reply.json).toMatchObject({ ok: true, message: expect.stringContaining('Asked') });
    expect(existsSync(join(controlDir, `${id}.json`))).toBe(true);
  });

  it("returns a refusal as JSON: a batch whose process isn't a sandwright run", async ({
    tempDir,
  }) => {
    const { controlDir, post, save } = await setup({ tempDir });
    await save(runRecord({ status: 'running', pid: process.pid }));

    const reply = await post(`/api/batches/${runRecord().batchId}/stop`);

    expect(reply.status).toBe(409);
    expect(reply.json).toMatchObject({
      ok: false,
      reason: expect.stringContaining('Nothing was signalled.'),
    });
    expect(existsSync(controlDir)).toBe(false);
  });

  it('refuses to retry a run that is still running, as JSON', async ({ tempDir }) => {
    const { post, save } = await setup({ tempDir });
    await save(runRecord({ status: 'running', pid: process.pid }));

    const reply = await post(`/api/runs/${id}/retry`);

    expect(reply).toEqual({
      status: 409,
      json: { ok: false, reason: `${id} is still running. Stop it first: sandwright stop ${id}` },
    });
  });

  it('refuses to continue a done run, as JSON', async ({ tempDir }) => {
    const { post, save } = await setup({ tempDir });
    await save(runRecord({ status: 'done' }));

    const reply = await post(`/api/runs/${id}/continue`, '{"iterations":3}');

    expect(reply.status).toBe(409);
    expect(reply.json).toMatchObject({ ok: false, reason: expect.stringContaining('is done') });
  });

  it('refuses a continue body with bad iterations', async ({ tempDir }) => {
    const { post, save } = await setup({ tempDir });
    await save(runRecord());

    expect((await post(`/api/runs/${id}/continue`, '{"iterations":0}')).status).toBe(400);
  });

  it('previews a discard with its commits, then deletes when confirmed', async ({ tempDir }) => {
    const { runsDir, post, save } = await setup({ tempDir });
    const repo = join(tempDir, 'app');
    const git = makeRepo(repo);
    await save(runRecord({ repo, branch, status: 'stopped' }));

    const preview = await post(`/api/runs/${id}/discard`);
    const kept = git('branch', '--list', branch);
    const applied = await post(`/api/runs/${id}/discard`, '{"confirm":true}');

    expect(preview.json).toMatchObject({
      ok: true,
      applied: false,
      commits: [expect.stringContaining('Add login')],
    });
    expect(kept).toContain(branch);
    expect(applied.json).toMatchObject({ ok: true, applied: true });
    expect(git('branch', '--list', branch)).toBe('');
    expect(await readRunRecord({ dir: runsDir, id })).toBeNull();
  });

  it.for([
    `/api/runs/${id}/stop`,
    `/api/batches/${runRecord().batchId}/stop`,
    `/api/runs/${id}/retry`,
    `/api/runs/${id}/continue`,
    `/api/runs/${id}/discard`,
  ])('refuses %s from an unpaired device in LAN mode', async (path, { tempDir }) => {
    const { controlDir, post, save } = await setup({ tempDir, lan: true });
    await save(runRecord({ status: 'running', pid: process.pid }));

    expect((await post(path, '{"confirm":true}')).status).toBe(401);
    expect(existsSync(controlDir)).toBe(false);
  });
});
