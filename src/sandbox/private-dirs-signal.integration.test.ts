import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { it } from './temp-dir.ts';

const MODULE = fileURLToPath(new URL('./private-dirs.ts', import.meta.url));

const SCRIPT = `
  import { writeFileSync } from 'node:fs';
  import { join } from 'node:path';
  const { makePrivateDirs } = await import(process.argv[1]);
  const dirs = makePrivateDirs(process.argv[2]);
  writeFileSync(join(dirs.home, '.credentials.json'), 'login');
  writeFileSync(join(dirs.tmp, 'scratch'), 'x');
  console.log(JSON.stringify(dirs));
  setInterval(() => {}, 1000);
`;

interface Dirs {
  readonly root: string;
  readonly home: string;
  readonly tmp: string;
}

const signalMidRun = async ({ signal, base }: { signal: NodeJS.Signals; base: string }) => {
  const child = spawn(process.execPath, ['--input-type=module', '-e', SCRIPT, MODULE, base], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const dirs = await new Promise<Dirs>((resolve) => {
    child.stdout.once('data', (data: Buffer) => resolve(JSON.parse(data.toString())));
  });
  const existedMidRun = existsSync(dirs.home) && existsSync(dirs.tmp);
  const exited = new Promise<NodeJS.Signals | null>((resolve) => {
    child.once('exit', (_code, by) => resolve(by));
  });
  child.kill(signal);
  return { dirs, existedMidRun, diedBy: await exited };
};

describe('makePrivateDirs on a fatal signal', () => {
  (['SIGINT', 'SIGTERM'] as const).forEach((signal) => {
    it(`removes the private home and tmp on ${signal}, then dies by it`, async ({ tempDir }) => {
      const { dirs, existedMidRun, diedBy } = await signalMidRun({ signal, base: tempDir });

      expect(existedMidRun).toBe(true);
      expect(existsSync(dirs.home)).toBe(false);
      expect(existsSync(dirs.tmp)).toBe(false);
      expect(existsSync(dirs.root)).toBe(false);
      expect(diedBy).toBe(signal);
    });
  });
});
