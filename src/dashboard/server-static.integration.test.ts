import { mkdir, writeFile } from 'node:fs/promises';
import { get, type IncomingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { it } from '#/test-support';
import { CONTENT_SECURITY_POLICY } from './constants.ts';
import { startDashboard } from './server.ts';

const fetchFile = (
  port: number,
  { path, headers = {} }: { path: string; headers?: Readonly<Record<string, string>> },
) =>
  new Promise<{ readonly status: number; readonly headers: IncomingHttpHeaders }>(
    (resolve, reject) => {
      get(
        { host: '127.0.0.1', port, path, headers: { host: `localhost:${port}`, ...headers } },
        (res) => {
          res.resume();
          res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers }));
        },
      ).on('error', reject);
    },
  );

const startWith = async ({
  tempDir,
  files,
}: {
  tempDir: string;
  files: Readonly<Record<string, string>>;
}) => {
  const distDir = join(tempDir, 'dist');
  await mkdir(join(distDir, 'assets'), { recursive: true });
  await writeFile(join(distDir, 'index.html'), '<div id="root"></div>');
  await Promise.all(
    Object.entries(files).map(async ([name, body]) => writeFile(join(distDir, name), body)),
  );
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir,
  });
  onTestFinished(() => dashboard.close());
  return dashboard;
};

const WORKER = '/assets/shell-worker-abc.js';

it('serves the service worker as a script whose scope is the whole dashboard', async ({
  tempDir,
}) => {
  const dashboard = await startWith({ tempDir, files: { [WORKER]: 'self;' } });

  const worker = await fetchFile(dashboard.port, {
    path: `${WORKER}?build=1`,
    headers: { 'service-worker': 'script' },
  });

  expect(worker.status).toBe(200);
  expect(worker.headers['content-type']).toBe('text/javascript; charset=utf-8');
  expect(worker.headers['service-worker-allowed']).toBe('/');
  expect(worker.headers['cache-control']).toBe('no-cache');
  expect(worker.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY);
  expect(worker.headers['x-content-type-options']).toBe('nosniff');
});

it('widens no scope for a plain script request', async ({ tempDir }) => {
  const dashboard = await startWith({ tempDir, files: { [WORKER]: 'self;' } });

  const script = await fetchFile(dashboard.port, { path: WORKER });

  expect(script.status).toBe(200);
  expect(script.headers['service-worker-allowed']).toBeUndefined();
});

it('widens no scope for a worker request that names something other than a script', async ({
  tempDir,
}) => {
  const dashboard = await startWith({ tempDir, files: { '/assets/data.json': '{}' } });

  const data = await fetchFile(dashboard.port, {
    path: '/assets/data.json',
    headers: { 'service-worker': 'script' },
  });

  expect(data.headers['service-worker-allowed']).toBeUndefined();
});

it('serves the web manifest and its icons with their own types, under the usual headers', async ({
  tempDir,
}) => {
  const distDir = join(tempDir, 'dist');
  await mkdir(distDir, { recursive: true });
  await writeFile(join(distDir, 'index.html'), '<div id="root"></div>');
  await writeFile(join(distDir, 'manifest.webmanifest'), '{"name":"sandwright"}');
  await writeFile(join(distDir, 'app-icon-192.png'), 'png');
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir,
  });
  onTestFinished(() => dashboard.close());

  const manifest = await fetchFile(dashboard.port, { path: '/manifest.webmanifest' });
  const icon = await fetchFile(dashboard.port, { path: '/app-icon-192.png' });

  expect(manifest.status).toBe(200);
  expect(manifest.headers['content-type']).toBe('application/manifest+json');
  expect(icon.headers['content-type']).toBe('image/png');
  expect(manifest.headers['x-content-type-options']).toBe('nosniff');
  expect(manifest.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY);
});
