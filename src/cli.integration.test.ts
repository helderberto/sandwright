import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const cli = fileURLToPath(new URL('./cli.ts', import.meta.url));

describe('cli', () => {
  it('runs on Node alone, with no TypeScript loader', async () => {
    const result = await promisify(execFile)(process.execPath, [cli], {
      env: { PATH: process.env.PATH, NODE_OPTIONS: '' },
    }).catch((error: { code: number; stderr: string }) => error);

    expect(result).toMatchObject({ code: 1, stderr: expect.stringContaining('Usage:') });
  });

  it('names an unknown command before the usage, and fails', async () => {
    const result = await promisify(execFile)(process.execPath, [cli, 'nope'], {
      env: { PATH: process.env.PATH, NODE_OPTIONS: '' },
    }).catch((error: { code: number; stderr: string }) => error);

    expect(result).toMatchObject({
      code: 1,
      stderr: expect.stringMatching(/^Unknown command: nope\n\n.*Usage:/s),
    });
  });

  it.each([
    ['--help'],
    ['-h'],
    ['help'],
    ['run', '--help'],
    ['init', '-h'],
    ['dashboard', '--help'],
    ['doctor', '--help'],
    ['clean', '--help'],
    ['runs', '--help'],
    ['status', '--help'],
    ['stop', '--help'],
    ['retry', '-h'],
    ['continue', '--help'],
    ['discard', '--help'],
    ['resolve', '--help'],
    ['unresolve', '-h'],
    ['mcp', '--help'],
  ])('prints the usage and succeeds for %s', async (...args: string[]) => {
    const result = await promisify(execFile)(process.execPath, [cli, ...args], {
      env: { PATH: process.env.PATH, NODE_OPTIONS: '' },
    });

    expect(result.stdout).toContain('Usage:');
  });
});
