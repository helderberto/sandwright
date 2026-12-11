import { setupError } from './setup-error.ts';

describe('setupError', () => {
  it('keeps the last lines of the output, without progress lines', () => {
    const output = [
      'Progress: resolved 1679, reused 0, downloaded 40, added 30',
      'Downloading esbuild: 6.51 MB/6.51 MB, done',
      '[WARN] Tarball download average speed 35 KiB/s is below 50 KiB/s',
      'Progress: resolved 1679, reused 0, downloaded 490, added 484',
      '',
      'Error: × installing dependencies',
      '╰─▶ failed to import a file: No such file or directory (os error 2)',
    ].join('\n');

    expect(setupError({ exitCode: 1, output })).toBe(
      'Setup failed (exit 1): Error: × installing dependencies\n╰─▶ failed to import a file: No such file or directory (os error 2)',
    );
  });

  it('caps a long last line', () => {
    const text = setupError({ exitCode: 2, output: 'x'.repeat(5_000) });

    expect(text.length).toBeLessThan(1_200);
    expect(text.startsWith('Setup failed (exit 2): …')).toBe(true);
  });

  it('says so when the setup printed nothing', () => {
    expect(setupError({ exitCode: 3, output: '\n\n' })).toBe(
      'Setup failed (exit 3) without output.',
    );
  });
});
