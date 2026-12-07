import { get, type IncomingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { it } from '#/test-support';
import { startDashboard, type DashboardOptions } from './server.ts';

interface Reply {
  readonly headers: IncomingHttpHeaders;
  readonly body: unknown;
}

const health = (port: number) =>
  new Promise<Reply>((resolve, reject) => {
    get(
      { host: '127.0.0.1', port, path: '/api/health', headers: { host: `localhost:${port}` } },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () =>
          resolve({
            headers: res.headers,
            body: JSON.parse(Buffer.concat(chunks).toString('utf8')),
          }),
        );
      },
    ).on('error', reject);
  });

const start = async (tempDir: string, overrides: Partial<DashboardOptions> = {}) => {
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
    ...overrides,
  });
  onTestFinished(() => dashboard.close());
  return dashboard.port;
};

describe('dashboard health', () => {
  it('reports its version with security headers', async ({ tempDir }) => {
    const reply = await health(await start(tempDir));

    expect(reply.body).toEqual({ ok: true, version: '9.9.9', installed: '9.9.9', outdated: false });
    expect(reply.headers).toMatchObject({
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'content-security-policy': expect.stringContaining("default-src 'self'"),
    });
  });

  it('reports the installed version, and flags one that differs', async ({ tempDir }) => {
    const port = await start(tempDir, { installedVersion: async () => '10.0.0' });

    expect((await health(port)).body).toEqual({
      ok: true,
      version: '9.9.9',
      installed: '10.0.0',
      outdated: true,
    });
  });
});
