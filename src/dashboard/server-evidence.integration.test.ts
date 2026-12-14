import { mkdir, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { join } from 'node:path';
import { evidenceDirOf, writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

const request = ({ port, path }: { port: number; path: string }) =>
  new Promise<{ status: number; type: string | undefined; body: Buffer }>((resolve, reject) => {
    get({ host: '127.0.0.1', port, path, headers: { host: `localhost:${port}` } }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({
          status: res.statusCode ?? 0,
          type: res.headers['content-type'],
          body: Buffer.concat(chunks),
        }),
      );
    }).on('error', reject);
  });

const setup = async (tempDir: string) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
  };
  const dashboard = await startDashboard({ port: 0, version: '9.9.9', ...dirs });
  onTestFinished(() => dashboard.close());
  return { ...dirs, port: dashboard.port };
};

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

describe('dashboard server evidence', () => {
  const kept = async ({ tempDir, names }: { tempDir: string; names: readonly string[] }) => {
    const { port, runsDir, logsDir } = await setup(tempDir);
    const logPath = join(logsDir, 'fix-login-1.log');
    const run = runRecord({ logPath, evidence: names.map((name) => ({ name })) });
    await writeRunRecord({ dir: runsDir, record: run });
    await mkdir(evidenceDirOf(logPath), { recursive: true });
    await writeFile(join(evidenceDirOf(logPath), 'light-360-home.png'), PNG);
    await writeFile(join(evidenceDirOf(logPath), 'unlisted.png'), PNG);
    await writeFile(join(logsDir, 'secret.txt'), 'secret');
    return { port, run };
  };

  it('serves an image the run recorded, as an image', async ({ tempDir }) => {
    const { port, run } = await kept({ tempDir, names: ['light-360-home.png'] });

    const reply = await request({ port, path: `/api/runs/${run.id}/evidence/light-360-home.png` });

    expect(reply.status).toBe(200);
    expect(reply.type).toBe('image/png');
    expect(reply.body.equals(PNG)).toBe(true);
  });

  it('refuses a file on disk the run did not record', async ({ tempDir }) => {
    const { port, run } = await kept({ tempDir, names: ['light-360-home.png'] });

    const reply = await request({ port, path: `/api/runs/${run.id}/evidence/unlisted.png` });

    expect(reply.status).toBe(404);
  });

  it('refuses a recorded name that climbs out of the folder', async ({ tempDir }) => {
    const { port, run } = await kept({ tempDir, names: ['../secret.txt', 'light-360-home.png'] });

    const reply = await request({
      port,
      path: `/api/runs/${run.id}/evidence/${encodeURIComponent('../secret.txt')}`,
    });

    expect(reply.status).toBe(404);
  });

  it('finds nothing for an unknown run, or a recorded file gone from disk', async ({ tempDir }) => {
    const { port, run } = await kept({ tempDir, names: ['gone.png'] });

    expect((await request({ port, path: '/api/runs/nope-1/evidence/a.png' })).status).toBe(404);
    expect((await request({ port, path: `/api/runs/${run.id}/evidence/gone.png` })).status).toBe(
      404,
    );
  });
});
