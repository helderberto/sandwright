import { mkdir, writeFile } from 'node:fs/promises';
import { request as httpRequest, type OutgoingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { it } from '#/test-support';
import { NO_MACHINE_STATE } from './machine-state.ts';
import type { ProjectSetup, SetupStatus } from './project-setup.ts';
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

const STATUS: SetupStatus = {
  repo: '/work/shop',
  watched: true,
  checks: [{ label: 'gh', status: 'ok', detail: 'signed in', fix: null }],
  ready: [{ number: 3, title: 'Fix login', url: 'https://github.com/acme/shop/issues/3' }],
  unlabelled: [],
};

const fakeSetup = (): ProjectSetup & { readonly labelled: number[] } => {
  const labelled: number[] = [];
  return {
    labelled,
    add: async ({ target, dryRun }) => ({
      ok: true,
      output: dryRun ? `Would set up ${target}` : `Set up ${target}`,
      repo: '/work/shop',
    }),
    status: async () => STATUS,
    label: async ({ number }) => {
      labelled.splice(labelled.length, 0, number);
    },
    triage: async () => ({ ok: true, output: 'Labelled 2 issues agent-ready' }),
  };
};

const start = async ({ tempDir, setup }: { tempDir: string; setup: ProjectSetup }) => {
  const distDir = join(tempDir, 'dist');
  await mkdir(distDir, { recursive: true });
  await writeFile(join(distDir, 'index.html'), '<html><head></head></html>');
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir,
    setup,
    readMachine: async () =>
      ({
        ...NO_MACHINE_STATE,
        projects: [{ id: 'shop', repo: '/work/shop', name: 'shop', state: 'watching' }],
      }) as never,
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
  return (path: string, body: unknown, overrides: OutgoingHttpHeaders = {}) =>
    send({
      port,
      method: 'POST',
      path,
      headers: { ...headers, ...overrides },
      body: JSON.stringify(body),
    });
};

describe('adding a project from the page', () => {
  it('previews the setup without its status', async ({ tempDir }) => {
    const post = await start({ tempDir, setup: fakeSetup() });

    const response = await post('/api/projects/add', { target: '../shop', dryRun: true });

    expect(response.status).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      ok: true,
      output: 'Would set up ../shop',
      repo: '/work/shop',
      status: null,
    });
  });

  it('adds the repo, then answers with its checks and first tasks', async ({ tempDir }) => {
    const post = await start({ tempDir, setup: fakeSetup() });

    const response = await post('/api/projects/add', { target: '../shop', dryRun: false });

    expect(JSON.parse(response.body)).toMatchObject({ ok: true, status: STATUS });
  });

  it('labels an issue of a listed repo agent-ready', async ({ tempDir }) => {
    const setup = fakeSetup();
    const post = await start({ tempDir, setup });

    const response = await post('/api/projects/label', { repo: '/work/shop', number: 7 });

    expect(response.status).toBe(200);
    expect(setup.labelled).toEqual([7]);
  });

  it('refuses a repo the machine does not list', async ({ tempDir }) => {
    const setup = fakeSetup();
    const post = await start({ tempDir, setup });

    const response = await post('/api/projects/label', { repo: '/elsewhere', number: 7 });

    expect(response.status).toBe(404);
    expect(setup.labelled).toEqual([]);
  });

  it('refuses a request without the page token', async ({ tempDir }) => {
    const post = await start({ tempDir, setup: fakeSetup() });

    const response = await post(
      '/api/projects/add',
      { target: '../shop', dryRun: true },
      { 'x-sandwright-csrf': 'wrong' },
    );

    expect(response.status).toBe(403);
  });

  it('refuses a target that would read as a flag', async ({ tempDir }) => {
    const post = await start({ tempDir, setup: fakeSetup() });

    const response = await post('/api/projects/add', { target: '--yes', dryRun: false });

    expect(response.status).toBe(400);
  });
});
