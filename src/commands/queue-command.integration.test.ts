import { spawnSync } from 'node:child_process';
import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addBatch, queueLockPath, takeQueueLock } from '#/batch-queue';
import { it } from '#/test-support';

const cli = fileURLToPath(new URL('../cli.ts', import.meta.url));

const queue = ({ home, args }: { home: string; args: readonly string[] }) =>
  spawnSync(process.execPath, [cli, 'queue', ...args, '--repo', join(home, 'repo')], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: home, NODE_OPTIONS: '' },
  });

const queueDir = (home: string) => join(home, '.local', 'state', 'sandwright', 'batch-queue');

const seed = async ({
  home,
  argv,
  minute,
}: {
  home: string;
  argv: readonly string[];
  minute: number;
}) =>
  addBatch({
    dir: queueDir(home),
    repo: join(home, 'repo'),
    argv,
    now: new Date(Date.UTC(2026, 11, 5, 9, minute)),
  });

describe('sandwright queue', () => {
  it('lists pending batches in the order they were added', async ({ tempDir }) => {
    await seed({ home: tempDir, argv: ['run', '--issues', '160', '161'], minute: 0 });
    await seed({ home: tempDir, argv: ['continue', 'hpc5m0', '--iterations', '3'], minute: 1 });
    expect(queue({ home: tempDir, args: ['add', '--pr', '7'] }).status).toBe(0);

    const result = queue({ home: tempDir, args: [] });

    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(
      /1\. \w{6} {2}sandwright run --issues 160 161\n.*2\. \w{6} {2}sandwright continue hpc5m0 --iterations 3\n.*3\. \w{6} {2}sandwright run --pr 7/s,
    );
  });

  it('drops a batch with rm', async ({ tempDir }) => {
    const { id } = await seed({ home: tempDir, argv: ['run', '--issues', '160'], minute: 0 });

    expect(queue({ home: tempDir, args: ['rm', id] }).status).toBe(0);
    expect(queue({ home: tempDir, args: [] }).stdout).toContain('Nothing queued');
    expect(queue({ home: tempDir, args: ['rm', id] })).toMatchObject({
      status: 1,
      stderr: expect.stringContaining(`No batch ${id}`),
    });
  });

  it('refuses a batch whose run options are wrong, queueing nothing', ({ tempDir }) => {
    const result = queue({ home: tempDir, args: ['add', '--issues', '1', '--parallel', 'zero'] });

    expect(result.status).toBe(1);
    expect(queue({ home: tempDir, args: [] }).stdout).toContain('Nothing queued');
  });

  it('exits when another runner holds the repo, naming it', async ({ tempDir }) => {
    const path = queueLockPath({ dir: queueDir(tempDir), repo: join(tempDir, 'repo') });
    await takeQueueLock({ path, pid: process.pid, isAlive: () => true });

    const result = queue({ home: tempDir, args: ['run'] });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`pid ${process.pid}`);
  });

  it('runs nothing and frees the lock when the queue is empty', async ({ tempDir }) => {
    const path = queueLockPath({ dir: queueDir(tempDir), repo: join(tempDir, 'repo') });

    const result = queue({ home: tempDir, args: ['run'] });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Queue empty');
    await expect(access(path)).rejects.toThrow();
  });
});
