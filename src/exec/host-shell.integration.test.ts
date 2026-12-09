import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { createHostShell } from './host-shell.ts';

describe('createHostShell', () => {
  it('runs a command in the folder with the env added', async ({ tempDir }) => {
    const shell = createHostShell({ cwd: tempDir, env: { SANDWRIGHT_SLOT: '4' } });

    await shell('echo "db_$SANDWRIGHT_SLOT" > out.txt');

    await expect(readFile(join(tempDir, 'out.txt'), 'utf8')).resolves.toBe('db_4\n');
  });

  it('fails when the command exits non-zero', async ({ tempDir }) => {
    const shell = createHostShell({ cwd: tempDir, env: {} });

    await expect(shell('echo nope >&2; exit 2')).rejects.toThrow('nope');
  });
});
