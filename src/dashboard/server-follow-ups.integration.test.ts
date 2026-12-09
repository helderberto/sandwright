import { get } from 'node:http';
import { join } from 'node:path';
import { it } from '#/test-support';
import { startDashboard, type DashboardOptions } from './server.ts';

const followUps = (port: number) =>
  new Promise<unknown>((resolve, reject) => {
    get(
      { host: '127.0.0.1', port, path: '/api/follow-ups', headers: { host: `localhost:${port}` } },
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

const OPEN = {
  repo: '/home/me/app',
  number: 12,
  title: 'Check by hand: Sort (#670)',
  url: 'https://github.com/me/app/issues/12',
  runId: 'run-1',
  criteria: [{ text: 'Run it on a Mac', done: false }],
};

describe('dashboard follow-ups', () => {
  it('lists none when it reads none', async ({ tempDir }) => {
    expect(await followUps(await start(tempDir))).toEqual({ followUps: [] });
  });

  it('lists the open follow-ups it reads, with their checklists', async ({ tempDir }) => {
    const port = await start(tempDir, { readFollowUps: async () => [OPEN] });

    expect(await followUps(port)).toEqual({ followUps: [OPEN] });
  });
});
