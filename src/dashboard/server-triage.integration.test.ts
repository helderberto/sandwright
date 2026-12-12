import { mkdir } from 'node:fs/promises';
import { get } from 'node:http';
import { join } from 'node:path';
import { writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

const getJson = ({ port, path }: { port: number; path: string }) =>
  new Promise<unknown>((resolve, reject) => {
    get({ host: '127.0.0.1', port, path, headers: { host: `localhost:${port}` } }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))));
    }).on('error', reject);
  });

const setup = async (tempDir: string) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
  };
  await mkdir(dirs.logsDir, { recursive: true });
  const dashboard = await startDashboard({ port: 0, version: '9.9.9', ...dirs });
  onTestFinished(() => dashboard.close());
  return { ...dirs, dashboard };
};

describe('dashboard server triage', () => {
  it('shows only the latest run of a task as needing attention, with its earlier tries', async ({
    tempDir,
  }) => {
    const { dashboard, runsDir, logsDir } = await setup(tempDir);
    const logPath = join(logsDir, 'run.log');
    const older = runRecord({
      id: 'a',
      status: 'failed',
      queuedAt: '2026-12-04T09:00:00.000Z',
      logPath,
    });
    const newer = runRecord({ id: 'b', status: 'stopped', logPath });
    await writeRunRecord({ dir: runsDir, record: older });
    await writeRunRecord({ dir: runsDir, record: newer });

    const body = await getJson({ port: dashboard.port, path: '/api/runs' });

    expect(body).toMatchObject({
      runs: [
        {
          id: 'b',
          triage: {
            attention: true,
            earlier: [{ id: 'a', status: 'failed', queuedAt: '2026-12-04T09:00:00.000Z' }],
            supersededBy: null,
          },
        },
        { id: 'a', triage: { attention: false } },
      ],
    });
  });
});

describe('dashboard server triage, a closed issue', () => {
  it('takes a run whose issue is closed out of Needs attention', async ({ tempDir }) => {
    const runsDir = join(tempDir, 'runs');
    const logsDir = join(tempDir, 'logs');
    await mkdir(logsDir, { recursive: true });
    const issueUrl = 'https://github.com/me/app/issues/650';
    const dashboard = await startDashboard({
      port: 0,
      version: '9.9.9',
      runsDir,
      logsDir,
      controlDir: join(tempDir, 'control'),
      distDir: join(tempDir, 'dist'),
      readClosedIssues: async () => [issueUrl],
    });
    onTestFinished(() => dashboard.close());
    const record = runRecord({
      id: 'a',
      status: 'blocked',
      issue: { number: 650, title: 'Sort' },
      issueUrl,
      logPath: join(logsDir, 'run.log'),
    });
    await writeRunRecord({ dir: runsDir, record });

    const body = await getJson({ port: dashboard.port, path: '/api/runs' });

    expect(body).toMatchObject({
      runs: [
        { id: 'a', triage: { attention: false, supersededBy: { runId: null, url: issueUrl } } },
      ],
    });
  });
});
