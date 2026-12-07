import { mkdir, writeFile } from 'node:fs/promises';
import { get, type IncomingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { writeRunRecord } from '#/run-state';
import type { RunRecord } from '#/shared';
import { it } from '#/test-support';
import { startDashboard, type Dashboard } from './server.ts';

interface Reply {
  readonly status: number;
  readonly headers: IncomingHttpHeaders;
  readonly body: string;
}

const request = ({
  port,
  path,
  host = `localhost:${port}`,
}: {
  port: number;
  path: string;
  host?: string;
}) =>
  new Promise<Reply>((resolve, reject) => {
    get({ host: '127.0.0.1', port, path, headers: { host } }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({
          status: res.statusCode ?? 0,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        }),
      );
    }).on('error', reject);
  });

const record = ({
  logsDir,
  ...overrides
}: Partial<RunRecord> & { logsDir: string }): RunRecord => ({
  id: 'sandwright-fix-login-s1',
  batchId: 's1',
  name: 'fix-login',
  repo: '/home/me/app',
  branch: 'sandwright/fix-login-s1',
  brief: '/home/me/app/.sandwright/briefs/fix-login.md',
  model: 'claude-opus-5-5',
  sandbox: 'bwrap',
  maxIterations: 10,
  issue: null,
  status: 'done',
  queuedAt: '2026-12-05T09:30:00.000Z',
  startedAt: '2026-12-05T09:30:01.000Z',
  finishedAt: '2026-12-05T10:00:00.000Z',
  commits: 2,
  error: null,
  prUrl: null,
  logPath: join(logsDir, 'fix-login-s1.log'),
  pid: process.pid,
  issueUrl: null,
  base: null,
  batch: null,
  lineage: null,
  usage: null,
  resolvedAt: null,
  resolvedReason: null,
  currentPass: null,
  passes: [],
  ...overrides,
});

const setup = async (tempDir: string) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    distDir: join(tempDir, 'dist'),
  };
  await mkdir(dirs.logsDir, { recursive: true });
  const dashboard = await startDashboard({ port: 0, version: '9.9.9', pollMs: 20, ...dirs });
  onTestFinished(() => dashboard.close());
  return { ...dirs, dashboard };
};

const at = (dashboard: Dashboard, path: string) => request({ port: dashboard.port, path });

describe('dashboard server', () => {
  it('reports its health with security headers', async ({ tempDir }) => {
    const { dashboard } = await setup(tempDir);

    const reply = await at(dashboard, '/api/health');

    expect(reply.status).toBe(200);
    expect(JSON.parse(reply.body)).toEqual({ ok: true, version: '9.9.9' });
    expect(reply.headers).toMatchObject({
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'content-security-policy': expect.stringContaining("default-src 'self'"),
    });
  });

  it('lists runs, newest first', async ({ tempDir }) => {
    const { dashboard, runsDir, logsDir } = await setup(tempDir);
    const older = record({ logsDir, id: 'a', queuedAt: '2026-12-04T09:00:00.000Z' });
    const newer = record({ logsDir, id: 'b' });
    await writeRunRecord({ dir: runsDir, record: older });
    await writeRunRecord({ dir: runsDir, record: newer });

    const reply = await at(dashboard, '/api/runs');

    expect(JSON.parse(reply.body)).toEqual({
      runs: [
        { ...newer, allowedActions: ['retry', 'discard'] },
        { ...older, allowedActions: ['retry', 'discard'] },
      ],
    });
  });

  it('lists what each run allows, as sandwright runs does', async ({ tempDir }) => {
    const { dashboard, runsDir, logsDir } = await setup(tempDir);
    await writeRunRecord({ dir: runsDir, record: record({ logsDir, status: 'failed' }) });

    const reply = await at(dashboard, '/api/runs');

    expect(JSON.parse(reply.body)).toMatchObject({
      runs: [{ allowedActions: ['continue', 'retry', 'discard', 'resolve'] }],
    });
  });

  it('returns the last lines of a run log, masked', async ({ tempDir }) => {
    const { dashboard, runsDir, logsDir } = await setup(tempDir);
    const run = record({ logsDir });
    await writeRunRecord({ dir: runsDir, record: run });
    await writeFile(run.logPath, 'one\ntwo\ntoken ghp_abc123\n');

    const reply = await at(dashboard, `/api/runs/${run.id}/log?lines=2`);

    expect(JSON.parse(reply.body)).toEqual({ lines: ['two', 'token ***'] });
  });

  it('returns no lines for a run whose log is not written yet', async ({ tempDir }) => {
    const { dashboard, runsDir, logsDir } = await setup(tempDir);
    await writeRunRecord({ dir: runsDir, record: record({ logsDir }) });

    const reply = await at(dashboard, '/api/runs/sandwright-fix-login-s1/log');

    expect(JSON.parse(reply.body)).toEqual({ lines: [] });
  });

  it('finds no log for an unknown run, or one outside the logs folder', async ({ tempDir }) => {
    const { dashboard, runsDir, logsDir } = await setup(tempDir);
    const outside = join(tempDir, 'secret.txt');
    await writeFile(outside, 'secret');
    await writeRunRecord({ dir: runsDir, record: record({ logsDir, id: 'x', logPath: outside }) });

    expect((await at(dashboard, '/api/runs/unknown/log')).status).toBe(404);
    expect((await at(dashboard, '/api/runs/x/log')).status).toBe(404);
    expect((await at(dashboard, '/api/runs/..%2Fsecret/log')).status).toBe(404);
  });

  it('refuses a Host it does not serve', async ({ tempDir }) => {
    const { dashboard } = await setup(tempDir);

    const reply = await request({ port: dashboard.port, path: '/api/runs', host: 'evil.example' });

    expect(reply.status).toBe(403);
    expect(reply.headers['x-content-type-options']).toBe('nosniff');
  });

  it('says how to build the UI when it is not built', async ({ tempDir }) => {
    const { dashboard } = await setup(tempDir);

    const reply = await at(dashboard, '/');

    expect(reply.status).toBe(200);
    expect(reply.body).toContain('npm run dashboard:build');
  });

  it('serves the built UI, with a fallback to index.html for app routes', async ({ tempDir }) => {
    const { dashboard, distDir } = await setup(tempDir);
    await mkdir(join(distDir, 'assets'), { recursive: true });
    await writeFile(join(distDir, 'index.html'), '<div id="root"></div>');
    await writeFile(join(distDir, 'assets', 'app.js'), 'console.log(1);');
    await writeFile(join(tempDir, 'secret.txt'), 'secret');

    const script = await at(dashboard, '/assets/app.js');
    const route = await at(dashboard, '/runs/sandwright-fix-login-s1');

    expect(script).toMatchObject({ status: 200, body: 'console.log(1);' });
    expect(script.headers['content-type']).toBe('text/javascript; charset=utf-8');
    expect(route).toMatchObject({ status: 200, body: '<div id="root"></div>' });
    expect((await at(dashboard, '/assets/missing.js')).status).toBe(404);
    expect((await at(dashboard, '/%2e%2e/secret.txt')).body).not.toContain('secret');
  });

  it('streams the runs on connect and again when they change', async ({ tempDir }) => {
    const { dashboard, runsDir, logsDir } = await setup(tempDir);
    // The record is written once, and awaited, so no write is still going when the folder is removed.
    const empty = Promise.withResolvers<undefined>();
    const events = new Promise<string>((resolve, reject) => {
      get(
        {
          host: '127.0.0.1',
          port: dashboard.port,
          path: '/api/events',
          headers: { host: `localhost:${dashboard.port}` },
        },
        (res) => {
          expect(res.headers['content-type']).toBe('text/event-stream; charset=utf-8');
          const received: string[] = [];
          res.on('data', (chunk: Buffer) => {
            received.push(chunk.toString('utf8'));
            const text = received.join('');
            if (text.includes('"runs":[]')) {
              empty.resolve(undefined);
            }
            if (text.includes('sandwright-fix-login-s1')) {
              res.destroy();
              resolve(text);
            }
          });
        },
      ).on('error', reject);
    });
    await empty.promise;
    await writeRunRecord({ dir: runsDir, record: record({ logsDir }) });

    const text = await events;
    expect(text).toMatch(/^event: runs\ndata: \{"runs":\[\]\}\n\n/);
    expect(text).toContain('event: runs\ndata: {"runs":[{"id":"sandwright-fix-login-s1"');
  });
});
