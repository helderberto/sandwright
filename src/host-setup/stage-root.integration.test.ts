import { it } from '#/test-support';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeStageRoot, pruneStageRoots } from './stage-root.ts';

const MODULE = fileURLToPath(new URL('./stage-root.ts', import.meta.url));

const SCRIPT = `
  const { makeStageRoot } = await import(process.argv[1]);
  console.log(makeStageRoot(process.argv[2]).root);
  setInterval(() => {}, 1000);
`;

const rootOfChild = async ({ base, signal }: { base: string; signal: NodeJS.Signals }) => {
  const child = spawn(process.execPath, ['--input-type=module', '-e', SCRIPT, MODULE, base], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const root = await new Promise<string>((resolve) => {
    child.stdout.once('data', (data: Buffer) => resolve(data.toString().trim()));
  });
  const existed = existsSync(root);
  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill(signal);
  await exited;
  return { root, existed };
};

describe('makeStageRoot', () => {
  it('gives each call its own folder under the base, named by pid', async ({ tempDir }) => {
    const [first, second] = [makeStageRoot(tempDir), makeStageRoot(tempDir)];

    expect(first.root).not.toBe(second.root);
    expect(first.root.startsWith(join(tempDir, `${process.pid}-`))).toBe(true);
    expect(existsSync(first.root) && existsSync(second.root)).toBe(true);
    first.remove();
    second.remove();
    expect(existsSync(first.root) || existsSync(second.root)).toBe(false);
  });

  (['SIGINT', 'SIGTERM'] as const).forEach((signal) => {
    it(`removes its folder on ${signal}`, async ({ tempDir }) => {
      const { root, existed } = await rootOfChild({ base: tempDir, signal });

      expect(existed).toBe(true);
      expect(existsSync(root)).toBe(false);
    });
  });
});

describe('pruneStageRoots', () => {
  it('removes folders of dead pids and keeps live ones', async ({ tempDir }) => {
    await Promise.all(
      ['111-a', '222-b', 'junk'].map((name) => mkdir(join(tempDir, name), { recursive: true })),
    );
    await writeFile(join(tempDir, '111-a', 'file'), 'x');

    await pruneStageRoots({ base: tempDir, isAlive: (pid) => pid === 222 });

    expect((await readdir(tempDir)).sort()).toEqual(['222-b', 'junk']);
  });

  it('does nothing when the base is missing', async ({ tempDir }) => {
    await expect(
      pruneStageRoots({ base: join(tempDir, 'none'), isAlive: () => false }),
    ).resolves.toBeUndefined();
  });
});
