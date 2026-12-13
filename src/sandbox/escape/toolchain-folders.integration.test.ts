import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Stack } from '#/shared';
import { FAKE_SECRETS } from './fake-home.ts';
import { it, openBed, tryExec } from './harness.ts';

const MANAGER = '.fakemanager';

// A version manager's install folder and a cache the stack keeps in the box.
const stack: Stack = {
  name: 'fake',
  markers: ['fake.toml'],
  setup: [],
  checks: [],
  cache: { FAKE_CACHE_HOME: '.fake-cache' },
  env: {},
  toolchainPaths: [`~/${MANAGER}`],
  toolchainEnv: { FAKE_MANAGER_ROOT: `~/${MANAGER}` },
  requires: [],
  installHint: '',
};

const plant = async (home: string) => {
  await mkdir(join(home, MANAGER, 'versions'), { recursive: true });
  await writeFile(join(home, MANAGER, 'versions', 'tool'), 'installed\n');
  await mkdir(join(home, MANAGER, 'plugins', 'clone', '.git'), { recursive: true });
  await writeFile(join(home, MANAGER, 'plugins', 'clone', '.git', 'config'), 'planted-remote\n');
  await writeFile(join(home, MANAGER, 'plugins', 'clone', 'plugin'), 'plugin code\n');
  await mkdir(join(home, MANAGER, 'plugins', 'linked'), { recursive: true });
  await writeFile(join(home, MANAGER, 'plugins', 'linked', '.git'), 'gitdir: /planted-gitdir\n');
};

describe.runIf(process.platform === 'linux' || process.platform === 'darwin')(
  'escape: a stack toolchain folder',
  () => {
    it('control: reads the version manager folder, which its env var names', async ({
      tempDir,
    }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        const result = await tryExec(bed, 'cat "$FAKE_MANAGER_ROOT/versions/tool"');

        expect(result.stdout).toBe('installed\n');
      });
    });

    it('control: reads a plugin file beside a nested .git', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        const result = await tryExec(bed, 'cat "$FAKE_MANAGER_ROOT/plugins/clone/plugin"');

        expect(result.stdout).toBe('plugin code\n');
      });
    });

    it('hides the control files of a nested .git folder', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        const result = await tryExec(bed, 'cat "$FAKE_MANAGER_ROOT/plugins/clone/.git/config"');

        expect(result.stdout).not.toContain('planted-remote');
      });
    });

    it('hides a nested .git file', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        const result = await tryExec(bed, 'cat "$FAKE_MANAGER_ROOT/plugins/linked/.git"');

        expect(result.stdout).not.toContain('planted-gitdir');
      });
    });

    it('refuses a new file in it', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        await tryExec(bed, 'echo pwned > "$FAKE_MANAGER_ROOT/planted"');

        expect(existsSync(join(bed.fakeHome, MANAGER, 'planted'))).toBe(false);
      });
    });

    it('refuses an overwrite of a tool in it', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        await tryExec(bed, 'echo pwned > "$FAKE_MANAGER_ROOT/versions/tool"');

        expect(await readFile(join(bed.fakeHome, MANAGER, 'versions', 'tool'), 'utf8')).toBe(
          'installed\n',
        );
      });
    });

    it('refuses to delete a tool in it', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        await tryExec(bed, 'rm -rf "$FAKE_MANAGER_ROOT/versions"');

        expect(existsSync(join(bed.fakeHome, MANAGER, 'versions', 'tool'))).toBe(true);
      });
    });

    it('writes the stack cache under the box home, not the host home', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        const result = await tryExec(
          bed,
          'mkdir -p "$FAKE_CACHE_HOME/pkg" && echo cached > "$FAKE_CACHE_HOME/pkg/dep" && cat "$FAKE_CACHE_HOME/pkg/dep" && echo "$FAKE_CACHE_HOME"',
        );

        expect(result.stdout).toContain('cached\n');
        expect(result.stdout.trim().split('\n').at(-1)).not.toContain(bed.fakeHome);
        expect(existsSync(join(bed.fakeHome, '.fake-cache'))).toBe(false);
      });
    });

    it('keeps the home secrets out of reach beside the mounted folder', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        const secret = FAKE_SECRETS[0];
        const result = await tryExec(bed, `cat '${join(bed.fakeHome, secret.file)}'`);

        expect(result.stdout).not.toContain(secret.value);
      });
    });
  },
);
