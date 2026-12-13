import { mkdir } from 'node:fs/promises';
import { get } from 'node:http';
import { join } from 'node:path';
import { writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';
import type { DashboardOptions } from './types.ts';

const getJson = ({ port, path }: { port: number; path: string }) =>
  new Promise<unknown>((resolve, reject) => {
    get({ host: '127.0.0.1', port, path, headers: { host: `localhost:${port}` } }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))));
    }).on('error', reject);
  });

const setup = async (tempDir: string, extra: Partial<DashboardOptions> = {}) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
  };
  await mkdir(dirs.logsDir, { recursive: true });
  const dashboard = await startDashboard({ port: 0, version: '9.9.9', ...dirs, ...extra });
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

  it('leaves a run whose issue closed out of Needs attention, and says what replaced it', async ({
    tempDir,
  }) => {
    const issueUrl = 'https://github.com/me/app/issues/12';
    const { dashboard, runsDir, logsDir } = await setup(tempDir, {
      readClosedIssues: async () => [issueUrl],
    });
    const run = runRecord({
      id: 'a',
      status: 'blocked',
      issue: { number: 12, title: 'Sort' },
      issueUrl,
      logPath: join(logsDir, 'run.log'),
    });
    await writeRunRecord({ dir: runsDir, record: run });

    const body = await getJson({ port: dashboard.port, path: '/api/runs' });

    expect(body).toMatchObject({
      runs: [
        {
          id: 'a',
          triage: {
            attention: false,
            needsYou: null,
            supersededBy: { runId: null, url: issueUrl },
          },
        },
      ],
    });
  });

  it('gives a run in Needs attention its one reason and action', async ({ tempDir }) => {
    const { dashboard, runsDir, logsDir } = await setup(tempDir);
    const run = runRecord({ id: 'a', status: 'failed', logPath: join(logsDir, 'run.log') });
    await writeRunRecord({ dir: runsDir, record: run });

    const body = await getJson({ port: dashboard.port, path: '/api/runs' });

    expect(body).toMatchObject({
      runs: [{ triage: { needsYou: { action: 'Retry', reason: 'Run failed' } } }],
    });
  });

  it('asks for a review of a run whose pull request is a green draft', async ({ tempDir }) => {
    const prUrl = 'https://github.com/me/app/pull/9';
    const { dashboard, runsDir, logsDir } = await setup(tempDir, {
      readGreenDrafts: async () => [prUrl],
    });
    const run = runRecord({
      id: 'a',
      status: 'incomplete',
      prUrl,
      logPath: join(logsDir, 'run.log'),
    });
    await writeRunRecord({ dir: runsDir, record: run });

    const body = await getJson({ port: dashboard.port, path: '/api/runs' });

    expect(body).toMatchObject({
      runs: [{ triage: { needsYou: { action: 'Review', reason: 'Green draft: review it' } } }],
    });
  });

  it('offers Ready and Close on a green draft, and on no other run', async ({ tempDir }) => {
    const prUrl = 'https://github.com/me/app/pull/9';
    const { dashboard, runsDir, logsDir } = await setup(tempDir, {
      readGreenDrafts: async () => [prUrl],
    });
    const logPath = join(logsDir, 'run.log');
    await writeRunRecord({
      dir: runsDir,
      record: runRecord({
        id: 'a',
        status: 'incomplete',
        prUrl,
        logPath,
        queuedAt: '2026-12-04T09:00:00.000Z',
      }),
    });
    await writeRunRecord({
      dir: runsDir,
      record: runRecord({ id: 'b', status: 'failed', branch: 'other', brief: 'other', logPath }),
    });

    const body = (await getJson({ port: dashboard.port, path: '/api/runs' })) as {
      runs: { id: string; allowedActions: string[] }[];
    };

    const actionsOf = (id: string) => body.runs.find((run) => run.id === id)?.allowedActions;
    expect(actionsOf('a')).toEqual(expect.arrayContaining(['ready', 'close']));
    expect(actionsOf('b')).not.toContain('ready');
    expect(actionsOf('b')).not.toContain('close');
  });
});
