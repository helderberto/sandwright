import { it } from '#/test-support';
import { createExec } from './exec.ts';

describe('createExec', () => {
  it('runs a command in a folder and returns its output', async ({ tempDir }) => {
    const node = createExec({ bin: process.execPath, cwd: tempDir });

    await expect(node(['-e', 'process.stdout.write(process.cwd())'])).resolves.toContain(
      tempDir.split('/').pop(),
    );
  });

  it("fails with the command's error output", async ({ tempDir }) => {
    const node = createExec({ bin: process.execPath, cwd: tempDir });

    await expect(node(['-e', 'console.error("no such issue"); process.exit(1)'])).rejects.toThrow(
      'no such issue',
    );
  });

  it('keeps the output and exit code of a command that fails', async ({ tempDir }) => {
    const node = createExec({ bin: process.execPath, cwd: tempDir });

    await expect(
      node(['-e', 'process.stdout.write("partial"); process.exit(3)']),
    ).rejects.toMatchObject({ stdout: 'partial', exitCode: 3 });
  });
});
