import { it } from '#/test-support';
import { createExec } from './exec.ts';

describe('createExec errors', () => {
  it('never prints a token from the command output', async ({ tempDir }) => {
    const node = createExec({ bin: process.execPath, cwd: tempDir });

    await expect(
      node([
        '-e',
        'console.error("push to https://me:ghp_secret1@github.com failed"); process.exit(1)',
      ]),
    ).rejects.toThrow('push to https://***@github.com failed');
  });
});
