import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { it } from './temp-dir.ts';
import { openBox } from './open-box.ts';
import type { Box, RunSpec } from './types.ts';

const specFor = (worktree: string, argv: readonly string[]): RunSpec => ({
  worktree,
  env: {},
  network: { mode: 'observe', allow: [] },
  limits: {},
  argv,
  readOnly: [],
  writable: [],
  protectedPaths: [],
  pathDirs: [],
});

const sh = (worktree: string, script: string) => specFor(worktree, ['sh', '-c', script]);

// Bubblewrap runs on Linux and Seatbelt on macOS; CI runs these on both.
describe.runIf(process.platform === 'linux' || process.platform === 'darwin')('openBox', () => {
  const open = async (tempDir: string) => {
    const worktree = join(tempDir, 'work');
    await mkdir(worktree);
    const box = await openBox();
    return { box, worktree };
  };
  const closing = new Set<Box>();
  afterEach(() => {
    closing.forEach((box) => box.close());
    closing.clear();
  });

  it('runs a command in the worktree and returns its output', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    closing.add(box);

    const result = await box.run(sh(worktree, 'pwd; echo err >&2'));

    expect(result).toEqual({ exitCode: 0, stdout: `${worktree}\n`, stderr: 'err\n' });
  });

  it('feeds stdin to the command', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    closing.add(box);

    const result = await box.run({ ...specFor(worktree, ['cat']), stdin: 'hello' });

    expect(result.stdout).toBe('hello');
  });

  it('writes in the worktree and nowhere else', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    closing.add(box);
    const outside = join(tempDir, 'outside');
    await mkdir(outside);

    await box.run(sh(worktree, `echo a > in; echo b > '${outside}/out'`));

    expect(await readFile(join(worktree, 'in'), 'utf8')).toBe('a\n');
    expect(existsSync(join(outside, 'out'))).toBe(false);
  });

  it('gives the command only its allowlisted env', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    closing.add(box);
    vi.stubEnv('SANDWRIGHT_HOST_ONLY', 'leak');

    const result = await box.run({ ...sh(worktree, 'env'), env: { KEPT: '1' } });

    expect(result.stdout).toContain('KEPT=1');
    expect(result.stdout).toContain(`HOME=${box.home}`);
    expect(result.stdout).not.toContain('SANDWRIGHT_HOST_ONLY');
  });

  it('reports 128 plus the signal for a command a signal kills', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    closing.add(box);

    const result = await box.run(sh(worktree, 'kill -9 $$'));

    expect(result.exitCode).toBe(137);
  });

  it('keeps only a capped tail of a chatty command', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    closing.add(box);

    const result = await box.run(sh(worktree, 'head -c 500000 /dev/zero | tr "\\0" x; echo END'));

    expect(result.stdout.length).toBeLessThanOrEqual(64 * 1024);
    expect(result.stdout.endsWith('END\n')).toBe(true);
  });

  it('hands each stdout line to onLine as it arrives', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    closing.add(box);
    const lines: string[] = [];

    await box.run(sh(worktree, 'echo one; echo two'), { onLine: (line) => lines.push(line) });

    expect(lines).toEqual(['one', 'two']);
  });

  it('kills the whole tree on abort', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    closing.add(box);
    const controller = new AbortController();

    const running = box.run(sh(worktree, 'sleep 30 & wait'), { signal: controller.signal });
    controller.abort();

    expect((await running).exitCode).toBe(137);
  });

  it('kills a command past its timeout', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    closing.add(box);

    const result = await box.run(sh(worktree, 'sleep 30'), { timeoutMs: 300 });

    expect(result.exitCode).toBe(137);
  });

  it('removes its private folders on close', async ({ tempDir }) => {
    const { box } = await open(tempDir);

    box.close();

    expect(existsSync(box.home)).toBe(false);
  });

  it('refuses a read-only mount that holds the home', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    closing.add(box);

    await expect(
      box.run({ ...sh(worktree, 'true'), readOnly: [process.env.HOME ?? '/'] }),
    ).rejects.toThrow(/Refusing/);
  });

  // --die-with-parent arms late and a SIGKILL gives the host no cleanup, so the watcher pipe must do it.
  it('leaves nothing running when the host process gets SIGKILL', async ({ tempDir }) => {
    const worktree = join(tempDir, 'work');
    await mkdir(worktree);
    const late = join(worktree, 'late');
    const holder = `
      import { openBox } from ${JSON.stringify(pathToFileURL(join(import.meta.dirname, 'open-box.ts')).href)};
      const box = await openBox();
      await box.run({
        worktree: ${JSON.stringify(worktree)},
        env: {}, network: { mode: 'observe', allow: [] }, limits: {}, readOnly: [], writable: [], protectedPaths: [], pathDirs: [],
        argv: ['sh', '-c', 'sleep 4; echo late > late'],
      });
    `;
    const host = spawn(process.execPath, ['--input-type=module', '-e', holder], {
      stdio: 'ignore',
    });
    await sleep(1_500);

    host.kill('SIGKILL');
    await sleep(6_000);

    expect(existsSync(late)).toBe(false);
  });
});
