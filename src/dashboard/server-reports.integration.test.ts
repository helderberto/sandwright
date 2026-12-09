import { get } from 'node:http';
import { join } from 'node:path';

import { it } from '#/test-support';

import { startDashboard, type DashboardOptions } from './server.ts';

const reports = (port: number) =>
  new Promise<unknown>((resolve, reject) => {
    get(
      { host: '127.0.0.1', port, path: '/api/reports', headers: { host: `localhost:${port}` } },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))));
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

const stored = {
  at: '2026-01-10T08:00:00.000Z',
  report: {
    needsYou: ['#7 Search: blocked'],
    merged: [],
    reverted: [],
    flaky: [],
    costUsd: null,
    firstTry: { merged: 0, firstTry: 0 },
  },
};

describe('dashboard reports', () => {
  it('has none when no report went out', async ({ tempDir }) => {
    expect(await reports(await start(tempDir))).toEqual({ reports: [] });
  });

  it('serves the reports kept on the machine', async ({ tempDir }) => {
    const port = await start(tempDir, { readReports: async () => [stored] });

    expect(await reports(port)).toEqual({ reports: [stored] });
  });
});
