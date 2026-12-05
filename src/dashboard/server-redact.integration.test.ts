import { mkdir, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { join } from 'node:path';
import { writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

const SECRET = 'plain-looking-value-123';

const getJson = ({ port, path }: { port: number; path: string }) =>
  new Promise<unknown>((resolve, reject) => {
    get({ host: '127.0.0.1', port, path, headers: { host: `localhost:${port}` } }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))));
    }).on('error', reject);
  });

// A dashboard that knows one secret value, with one run whose error and title hold secrets.
const setup = async (tempDir: string) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    distDir: join(tempDir, 'dist'),
  };
  await mkdir(dirs.logsDir, { recursive: true });
  const readSecrets = vi.fn(() => [SECRET]);
  const dashboard = await startDashboard({ port: 0, version: '9.9.9', readSecrets, ...dirs });
  onTestFinished(() => dashboard.close());
  const run = runRecord({
    logPath: join(dirs.logsDir, 'run.log'),
    error: `push failed: ${SECRET} and ghp_abcdefghij1234`,
    issue: { number: 7, title: 'Rotate AKIAABCDEFGHIJKLMNOP' },
  });
  await writeRunRecord({ dir: dirs.runsDir, record: run });
  await writeFile(run.logPath, `push with ${SECRET}\n`);
  return { port: dashboard.port, run, readSecrets };
};

describe('dashboard server masking', () => {
  it('masks secrets in the runs it lists', async ({ tempDir }) => {
    const { port, run, readSecrets } = await setup(tempDir);

    expect(await getJson({ port, path: '/api/runs' })).toMatchObject({
      runs: [{ error: 'push failed: *** and ***', issue: { number: 7, title: 'Rotate ***' } }],
    });
    expect(readSecrets).toHaveBeenCalledWith([run.repo]);
  });

  it("masks the secret values of the run's repo in its log", async ({ tempDir }) => {
    const { port, run, readSecrets } = await setup(tempDir);

    expect(await getJson({ port, path: `/api/runs/${run.id}/log` })).toEqual({
      lines: ['push with ***'],
    });
    expect(readSecrets).toHaveBeenCalledWith([run.repo]);
  });
});
