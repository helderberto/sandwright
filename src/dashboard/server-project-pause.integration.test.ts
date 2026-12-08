import { mkdir, writeFile } from 'node:fs/promises';
import { request as httpRequest, type OutgoingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { isProjectPaused, projectId } from '#/projects';
import { it } from '#/test-support';
import { NO_MACHINE_STATE } from './machine-state.ts';
import { startDashboard } from './server.ts';

const send = ({
  port,
  method,
  path,
  headers,
  body,
}: {
  port: number;
  method: string;
  path: string;
  headers: OutgoingHttpHeaders;
  body?: string;
}) =>
  new Promise<{ status: number; body: string }>((resolve, reject) => {
    const req = httpRequest({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }),
      );
    });
    req.on('error', reject);
    req.end(body);
  });

const REPO = '/me/app';

const project = {
  id: projectId(REPO),
  repo: REPO,
  state: 'watching',
  dailyBudgetMs: null,
  parallel: null,
} as const;

const setup = async (tempDir: string) => {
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
    readMachine: async () => ({ ...NO_MACHINE_STATE, projects: [project] }),
  });
  onTestFinished(() => dashboard.close());
  const { port } = dashboard;
  const host = `localhost:${port}`;
  const page = await send({ port, method: 'GET', path: '/', headers: { host } });
  const csrf = /name="sandwright-csrf" content="([^"]+)"/.exec(page.body)?.[1] ?? '';
  const headers = {
    host,
    origin: `http://${host}`,
    'content-type': 'application/json',
    'x-sandwright-csrf': csrf,
  };
  const post = (path: string, overrides: OutgoingHttpHeaders = {}) =>
    send({ port, method: 'POST', path, headers: { ...headers, ...overrides }, body: '{}' });
  return { ...dirs, post };
};

describe('pausing a project from the dashboard', () => {
  it('pauses the project until it is resumed', async ({ tempDir }) => {
    const { controlDir, post } = await setup(tempDir);

    const paused = await post(`/api/projects/${project.id}/pause`);
    expect(paused).toEqual({ status: 200, body: JSON.stringify({ ok: true }) });
    expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(true);

    const resumed = await post(`/api/projects/${project.id}/resume`);
    expect(resumed.status).toBe(200);
    expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(false);
  });

  it('refuses without the page token, pausing nothing', async ({ tempDir }) => {
    const { controlDir, post } = await setup(tempDir);

    const reply = await post(`/api/projects/${project.id}/pause`, { 'x-sandwright-csrf': 'nope' });

    expect(reply.status).toBe(403);
    expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(false);
  });

  it('answers 404 for a project the machine file does not list', async ({ tempDir }) => {
    const { post } = await setup(tempDir);

    expect((await post(`/api/projects/${projectId('/me/other')}/pause`)).status).toBe(404);
    expect((await post('/api/projects/not-an-id/pause')).status).toBe(404);
  });
});
