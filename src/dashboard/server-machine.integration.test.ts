import { get } from 'node:http';
import { join } from 'node:path';
import { it } from '#/test-support';
import { startDashboard, type DashboardOptions } from './server.ts';

const machine = (port: number) =>
  new Promise<unknown>((resolve, reject) => {
    get(
      { host: '127.0.0.1', port, path: '/api/machine', headers: { host: `localhost:${port}` } },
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

describe('dashboard machine', () => {
  it('reports no cap and no watches when it knows of none', async ({ tempDir }) => {
    expect(await machine(await start(tempDir))).toEqual({
      maxAgents: null,
      defaults: {},
      watches: [],
      usage: null,
      queues: [],
      projects: [],
      batchQueues: [],
      refusals: [],
    });
  });

  it('reports the cap, the defaults and the live watches it reads', async ({ tempDir }) => {
    const state = {
      machineName: 'laptop',
      maxAgents: 3,
      defaults: { parallel: 2 },
      watches: [
        {
          batchId: '20261207-0900',
          nextCheckAt: '2026-12-07T09:05:00.000Z',
          repo: '/home/me/app',
          dailyBudgetMs: 7_200_000,
        },
      ],
      usage: {
        recordedAt: '2026-12-07T08:48:00.000Z',
        fiveHour: { usedPercentage: 62, resetsAt: '2026-12-07T12:00:00.000Z' },
        sevenDay: null,
      },
      queues: [],
      projects: [],
      batchQueues: [],
    };
    const port = await start(tempDir, { readMachine: async () => state });

    expect(await machine(port)).toEqual(state);
  });
});
