import { execFile } from 'node:child_process';
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { it } from './temp-dir.ts';
import { OOM_WATCH_SCRIPT } from './scope-args.ts';

const run = promisify(execFile);

// A tool that systemd's SIGTERM, sent to the whole scope after an OOM kill, reaches mid-run.
const termedTool = async ({ dir, name }: { dir: string; name: string }) => {
  const bin = join(dir, 'bin');
  await mkdir(bin, { recursive: true });
  await writeFile(join(bin, name), `#!/bin/sh\nkill -TERM $$\necho finished > "${dir}/${name}"\n`);
  await chmod(join(bin, name), 0o755);
  return bin;
};

describe('OOM_WATCH_SCRIPT', () => {
  it('lets the tools that read the cgroup finish when the scope gets SIGTERM meanwhile', async ({
    tempDir,
  }) => {
    const bin = await termedTool({ dir: tempDir, name: 'sed' });
    await termedTool({ dir: tempDir, name: 'grep' });

    await run('/bin/sh', ['-c', OOM_WATCH_SCRIPT, 'scope', join(tempDir, 'marker'), 'true'], {
      env: { PATH: `${bin}:${process.env.PATH}` },
    });

    expect(await readFile(join(tempDir, 'sed'), 'utf8')).toBe('finished\n');
    expect(await readFile(join(tempDir, 'grep'), 'utf8')).toBe('finished\n');
  });
});
