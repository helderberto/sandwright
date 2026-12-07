import { mkdir, writeFile } from 'node:fs/promises';
import { get, type IncomingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { it } from '#/test-support';
import { CONTENT_SECURITY_POLICY } from './constants.ts';
import { startDashboard } from './server.ts';

const fetchFile = (port: number, path: string) =>
  new Promise<{ readonly status: number; readonly headers: IncomingHttpHeaders }>(
    (resolve, reject) => {
      get({ host: '127.0.0.1', port, path, headers: { host: `localhost:${port}` } }, (res) => {
        res.resume();
        res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers }));
      }).on('error', reject);
    },
  );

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

  const manifest = await fetchFile(dashboard.port, '/manifest.webmanifest');
  const icon = await fetchFile(dashboard.port, '/app-icon-192.png');

  expect(manifest.status).toBe(200);
  expect(manifest.headers['content-type']).toBe('application/manifest+json');
  expect(icon.headers['content-type']).toBe('image/png');
  expect(manifest.headers['x-content-type-options']).toBe('nosniff');
  expect(manifest.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY);
});
