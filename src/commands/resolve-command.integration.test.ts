import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { shortRunId } from '#/shared';
import { it, runRecord } from '#/test-support';

const cli = fileURLToPath(new URL('../cli.ts', import.meta.url));

const runsDir = (home: string) => join(home, '.local', 'state', 'sandwright', 'runs');

const seed = async ({ home, ids }: { home: string; ids: readonly string[] }) => {
  await mkdir(runsDir(home), { recursive: true });
  await Promise.all(
    ids.map((id) =>
      writeFile(
        join(runsDir(home), `${id}.json`),
        JSON.stringify(
          runRecord({
            id,
            batchId: 'b-1',
            status: 'failed',
            finishedAt: '2026-12-01T00:00:00.000Z',
          }),
        ),
      ),
    ),
  );
};

const stored = async ({ home, id }: { home: string; id: string }) =>
  JSON.parse(await readFile(join(runsDir(home), `${id}.json`), 'utf8')) as Record<string, unknown>;

const sandwright = ({ home, args }: { home: string; args: readonly string[] }) =>
  promisify(execFile)(process.execPath, [cli, ...args], {
    env: { PATH: process.env.PATH, NODE_OPTIONS: '', HOME: home },
  }).catch((error: { code: number; stdout: string; stderr: string }) => error);

describe('sandwright resolve', () => {
  it('resolves run ids with a quoted reason, and unresolves one', async ({ tempDir }) => {
    await seed({ home: tempDir, ids: ['run-a', 'run-b'] });
    const reason = 'fixed in "0.10.1", it\'s out';

    const result = await sandwright({
      home: tempDir,
      args: ['resolve', 'run-a', 'run-b', '--reason', reason],
    });

    expect(result.stdout).toContain('Resolved run-a');
    expect(result.stdout).toContain('Resolved run-b');
    expect(await stored({ home: tempDir, id: 'run-a' })).toMatchObject({
      status: 'failed',
      resolvedAt: expect.any(String),
      resolvedReason: reason,
    });

    await sandwright({ home: tempDir, args: ['unresolve', 'run-a'] });

    expect(await stored({ home: tempDir, id: 'run-a' })).toMatchObject({
      resolvedAt: null,
      resolvedReason: null,
    });
  });

  it('resolves a batch', async ({ tempDir }) => {
    await seed({ home: tempDir, ids: ['run-a', 'run-b'] });

    const result = await sandwright({ home: tempDir, args: ['resolve', '--batch', 'b-1'] });

    expect(result.stdout).toContain('Resolved 2 runs: run-a, run-b.');
  });

  it('resolves failed runs older than a time', async ({ tempDir }) => {
    await seed({ home: tempDir, ids: ['run-a'] });

    const result = await sandwright({
      home: tempDir,
      args: ['resolve', '--failed-before', '2h', '--reason', 'old'],
    });

    expect(result.stdout).toContain('Resolved 1 run: run-a.');
    expect(await stored({ home: tempDir, id: 'run-a' })).toMatchObject({ resolvedReason: 'old' });
  });

  it('fails with the reason when a run is refused', async ({ tempDir }) => {
    await seed({ home: tempDir, ids: ['run-a'] });

    const result = await sandwright({ home: tempDir, args: ['unresolve', 'run-a'] });

    expect(result).toMatchObject({ code: 1, stderr: "run-a isn't resolved. Nothing to undo.\n" });
  });

  it('resolves and unresolves a run by its short id', async ({ tempDir }) => {
    await seed({ home: tempDir, ids: ['run-a', 'run-b'] });

    const resolved = await sandwright({ home: tempDir, args: ['resolve', shortRunId('run-a')] });

    expect(resolved.stdout).toContain('Resolved run-a');
    expect(await stored({ home: tempDir, id: 'run-a' })).toMatchObject({
      resolvedAt: expect.any(String),
    });

    const unresolved = await sandwright({
      home: tempDir,
      args: ['unresolve', shortRunId('run-a')],
    });

    expect(unresolved.stdout).toContain('run-a needs attention again.');
  });

  it('lists the runs an ambiguous prefix matches, and fails', async ({ tempDir }) => {
    await seed({ home: tempDir, ids: ['run-a', 'run-b'] });

    const result = await sandwright({ home: tempDir, args: ['resolve', 'run-'] });

    expect(result).toMatchObject({ code: 1, stdout: '' });
    expect(result.stderr).toContain('"run-" matches 2 runs');
    expect(result.stderr).toContain(`${shortRunId('run-b')}  run-b`);
  });
});
