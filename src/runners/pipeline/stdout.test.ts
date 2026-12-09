import { stdout } from './stdout.ts';

describe('stdout', () => {
  it("returns a command's output when it passes", async () => {
    await expect(
      stdout(Promise.resolve({ exitCode: 0, stdout: 'abc123\n', stderr: '' })),
    ).resolves.toBe('abc123\n');
  });

  it('throws its error when it fails', async () => {
    await expect(
      stdout(Promise.resolve({ exitCode: 128, stdout: '', stderr: 'fatal: bad revision\n' })),
    ).rejects.toThrow('fatal: bad revision');
  });
});
