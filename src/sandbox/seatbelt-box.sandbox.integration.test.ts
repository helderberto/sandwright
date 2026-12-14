import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from './temp-dir.ts';
import { openBox } from './open-box.ts';
import type { Box, RunSpec } from './types.ts';
import { SANDBOX_EXEC, SEATBELT_NESTED_ARGS } from './seatbelt-constants.ts';

const sh = (worktree: string, script: string): RunSpec => ({
  worktree,
  env: {},
  network: { mode: 'observe', allow: [] },
  limits: {},
  argv: ['sh', '-c', script],
  readOnly: [],
  writable: [],
  protectedPaths: [],
  pathDirs: [],
});

// Seatbelt runs on macOS only; CI runs these there.
describe.runIf(process.platform === 'darwin')('the Seatbelt box', () => {
  const closing = new Set<Box>();
  afterEach(() => {
    closing.forEach((box) => box.close());
    closing.clear();
  });
  const open = async (tempDir: string) => {
    const worktree = join(tempDir, 'work');
    await mkdir(worktree);
    const box = await openBox();
    closing.add(box);
    return { box, worktree };
  };

  it('makes mktemp write in the private tmp, which Apple mktemp ignores', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);

    const result = await box.run(sh(worktree, 'mktemp'));

    expect(result.stdout.trim().startsWith(`${box.tmp}/`)).toBe(true);
  });

  it('runs the xcrun shim of /usr/bin/git', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);

    const result = await box.run(sh(worktree, '/usr/bin/git --version'));

    expect(result.stdout, `exit ${result.exitCode}: ${result.stderr}`).toMatch(/^git version/);
  });

  it('loads a profile that opens an IOKit user-client class and Mach names', async ({
    tempDir,
  }) => {
    const { box, worktree } = await open(tempDir);

    const result = await box.run({
      ...sh(worktree, 'echo ok'),
      network: {
        mode: 'observe',
        allow: [],
        iokit: ['RootDomainUserClient'],
        mach: { register: ['org.a.*'], lookup: ['org.a.*'] },
      },
    });

    expect(result.stdout.trim(), `exit ${result.exitCode}: ${result.stderr}`).toBe('ok');
  });

  it('cannot start a sandbox of its own, so nesting is refused', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);

    const result = await box.run(sh(worktree, `${SANDBOX_EXEC} ${SEATBELT_NESTED_ARGS}`));

    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/sandbox_apply/);
  });

  it('shows no host process in ps, since the process table is denied', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);

    const result = await box.run(sh(worktree, 'ps -A 2>&1; pgrep -f launchd 2>&1; true'));

    expect(result.stdout).not.toMatch(/PID|launchd/);
  });

  it('leaves its private folders gone on close', async ({ tempDir }) => {
    const { box } = await open(tempDir);

    box.close();

    expect(existsSync(box.bin)).toBe(false);
  });
});
