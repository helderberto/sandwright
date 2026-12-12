import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { buildNotifier } from './build-notifier.ts';
import { notifierApp } from './notifier-app.ts';

describe('buildNotifier', () => {
  it('compiles, adds the icon and signs the app ad hoc', async ({ tempDir }) => {
    const run = vi.fn<(command: { bin: string; args: readonly string[] }) => Promise<void>>(
      async () => {},
    );

    const app = await buildNotifier({ home: tempDir, run });

    const staged = `${app}.new`;
    expect(app).toBe(notifierApp(tempDir));
    expect(run.mock.calls.map(([call]) => call)).toEqual([
      { bin: 'swiftc', args: ['--version'] },
      {
        bin: 'swiftc',
        args: [
          '-O',
          '-o',
          join(staged, 'Contents', 'MacOS', 'sandwright-notifier'),
          expect.stringMatching(/notifier\/main\.swift$/),
        ],
      },
      {
        bin: 'sips',
        args: [
          '-s',
          'format',
          'icns',
          expect.stringMatching(/app-icon-512\.png$/),
          '--out',
          join(staged, 'Contents', 'Resources', 'AppIcon.icns'),
        ],
      },
      { bin: 'codesign', args: ['--force', '--sign', '-', staged] },
    ]);
    const plist = await readFile(join(app, 'Contents', 'Info.plist'), 'utf8');
    expect(plist).toContain('dev.sandwright.notifier');
    expect(existsSync(staged)).toBe(false);
  });

  it('replaces an app built before', async ({ tempDir }) => {
    const old = join(notifierApp(tempDir), 'stale');
    await mkdir(notifierApp(tempDir), { recursive: true });
    await writeFile(old, '');

    await buildNotifier({ home: tempDir, run: async () => {} });

    expect(existsSync(old)).toBe(false);
  });

  it('says how to get swiftc when the command line tools are missing', async ({ tempDir }) => {
    const run = vi.fn(async () => {
      throw new Error('spawn swiftc ENOENT');
    });

    await expect(buildNotifier({ home: tempDir, run })).rejects.toThrow(
      'Building the sandwright Notifier needs swiftc, from the Xcode command line tools: xcode-select --install',
    );
    expect(existsSync(notifierApp(tempDir))).toBe(false);
  });
});
