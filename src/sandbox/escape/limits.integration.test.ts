import { execFileSync, execFile } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import { openBox, SCOPE_PROBE_ARGS, type Box, type RunSpec } from '#/sandbox';
import { it } from '#/test-support';

const run = promisify(execFile);

const userManagerRuns = () => {
  try {
    execFileSync('systemd-run', [...SCOPE_PROBE_ARGS], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

const specFor = ({
  worktree,
  script,
  limits,
}: {
  worktree: string;
  script: string;
  limits: RunSpec['limits'];
}): RunSpec => ({
  worktree,
  env: {},
  network: { mode: 'observe', allow: [] },
  limits,
  argv: ['sh', '-c', script],
  readOnly: [],
  writable: [],
  protectedPaths: [],
  pathDirs: [],
});

// Needs Linux and a running systemd user manager. CI's ubuntu runners have both.
describe.runIf(process.platform === 'linux' && userManagerRuns())('escape: run limits', () => {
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

  it('ends a command that passes its memory limit with the memory reason', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    const hog = `perl -e '$x = "a" x (512 * 1024 * 1024); sleep 5'`;

    const result = await box.run(specFor({ worktree, script: hog, limits: { memoryMb: 64 } }));

    expect(result.reason).toBe('memory');
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toContain('memory limit, 64M');
  });

  it('does not give the memory reason to an ordinary failure', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);

    const result = await box.run(specFor({ worktree, script: 'exit 3', limits: { memoryMb: 64 } }));

    expect(result).toMatchObject({ exitCode: 3 });
    expect(result.reason).toBeUndefined();
  });

  it('runs each command in a scope named after the box, with the CPU quota set', async ({
    tempDir,
  }) => {
    const { box, worktree } = await open(tempDir);
    const running = box.run(
      specFor({ worktree, script: 'sleep 4', limits: { cpuQuota: 10, memoryMb: 256 } }),
    );
    await sleep(1_000);

    const listed = await run('systemctl', [
      '--user',
      'list-units',
      '--type=scope',
      '--plain',
      '--no-legend',
      `sandwright-${box.id}-*`,
    ]);
    const unit = listed.stdout.trim().split(/\s+/)[0] ?? '';
    const shown = await run('systemctl', ['--user', 'show', unit, '-p', 'CPUQuotaPerSecUSec']);
    await running;

    expect(unit).toMatch(new RegExp(`^sandwright-${box.id}-[0-9a-f]{8}\\.scope$`));
    expect(shown.stdout.trim()).toBe('CPUQuotaPerSecUSec=100ms');
  });

  it('keeps the jail when limits are set', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);

    const result = await box.run(
      specFor({
        worktree,
        script: 'echo "$XDG_RUNTIME_DIR$DBUS_SESSION_BUS_ADDRESS"; ls /home',
        limits: {
          cpuQuota: 100,
        },
      }),
    );

    expect(result.stdout.trim()).toBe('');
  });
});
