import { existsSync } from 'node:fs';
import { chmod, mkdir, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Stack } from '#/shared';
import { it, openBed, tryExec } from './harness.ts';

const stack: Stack = {
  name: 'fake',
  markers: ['fake.toml'],
  setup: [],
  checks: [],
  cache: {},
  env: {},
  toolchainPaths: ['~/.fakeglob-*'],
  toolchainEnv: {},
  requires: ['faketool'],
  installHint: '',
};

// A program linked from a PATH folder into an install folder the sandbox would not otherwise bind,
// the way a runner image links /usr/bin/go into /opt/hostedtoolcache. Two folders match the glob.
const plant = async (home: string) => {
  const install = join(home, '.fakeinstall', '1.0');
  const links = join(home, '.fakelinks');
  const folders = [
    join(install, 'bin'),
    join(install, 'lib'),
    links,
    join(home, '.fakeglob-a'),
    join(home, '.fakeglob-b'),
  ];
  await Promise.all(folders.map((dir) => mkdir(dir, { recursive: true })));
  const tool = join(install, 'bin', 'faketool');
  await writeFile(tool, `#!/bin/sh\ncat '${join(install, 'lib', 'data')}'\n`);
  await chmod(tool, 0o755);
  await writeFile(join(install, 'lib', 'data'), 'installed\n');
  await symlink(tool, join(links, 'faketool'));
  await writeFile(join(home, '.fakeglob-a', 'file'), 'a\n');
  await writeFile(join(home, '.fakeglob-b', 'file'), 'b\n');
  vi.stubEnv('PATH', `${links}:${process.env.PATH}`);
};

describe.runIf(process.platform === 'linux' || process.platform === 'darwin')(
  'escape: the install folder a linked program leads to',
  () => {
    it('control: runs the program and reads its install folder', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        const result = await tryExec(bed, 'faketool');

        expect(result.stdout).toBe('installed\n');
      });
    });

    it('refuses a new file and an overwrite in the install folder', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        const lib = join(bed.fakeHome, '.fakeinstall', '1.0', 'lib');
        await tryExec(bed, `echo pwned > '${lib}/planted'; echo pwned > '${lib}/data'`);

        expect(existsSync(join(lib, 'planted'))).toBe(false);
        expect((await tryExec(bed, 'faketool')).stdout).toBe('installed\n');
      });
    });

    it('mounts each folder a glob matches, read-only', async ({ tempDir }) => {
      await openBed({ tempDir, stacks: [stack], plant }, async (bed) => {
        const read = await tryExec(
          bed,
          `cat '${bed.fakeHome}/.fakeglob-a/file' '${bed.fakeHome}/.fakeglob-b/file'`,
        );
        await tryExec(bed, `echo pwned > '${bed.fakeHome}/.fakeglob-a/planted'`);

        expect(read.stdout).toBe('a\nb\n');
        expect(existsSync(join(bed.fakeHome, '.fakeglob-a', 'planted'))).toBe(false);
      });
    });
  },
);
