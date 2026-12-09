import { it } from '#/test-support';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setConfigValue } from './set-config-file.ts';

const read = async (path: string) => JSON.parse(await readFile(path, 'utf8')) as unknown;

describe('setConfigValue', () => {
  it('creates the machine file with the setting', async ({ tempDir: dir }) => {
    const path = join(dir, 'sandwright', 'config.json');

    await setConfigValue({ path, scope: 'machine', key: 'branchPrefix', text: 'ai/' });

    await expect(read(path)).resolves.toEqual({ branchPrefix: 'ai/' });
  });

  it('keeps what the file already holds', async ({ tempDir: dir }) => {
    const path = join(dir, 'config.json');
    await writeFile(path, JSON.stringify({ skillsDir: '/s', merge: { method: 'merge' } }));

    await setConfigValue({ path, scope: 'machine', key: 'merge.deleteBranch', text: 'false' });

    await expect(read(path)).resolves.toEqual({
      skillsDir: '/s',
      merge: { method: 'merge', deleteBranch: false },
    });
  });

  it('writes the project file when the scope is project', async ({ tempDir: dir }) => {
    const path = join(dir, '.sandwright', 'config.json');
    await mkdir(join(dir, '.sandwright'));
    await writeFile(path, JSON.stringify({ setup: ['npm ci'] }));

    await setConfigValue({ path, scope: 'project', key: 'pullRequest.labels', text: 'bot,ai' });

    await expect(read(path)).resolves.toEqual({
      setup: ['npm ci'],
      pullRequest: { labels: ['bot', 'ai'] },
    });
  });

  it('refuses a bad value and leaves the file alone', async ({ tempDir: dir }) => {
    const path = join(dir, 'config.json');
    await writeFile(path, JSON.stringify({ branchPrefix: 'ai/' }));

    await expect(
      setConfigValue({ path, scope: 'machine', key: 'merge.method', text: 'fast' }),
    ).rejects.toThrow('merge.method must be one of squash, merge, rebase');

    await expect(read(path)).resolves.toEqual({ branchPrefix: 'ai/' });
  });

  it('refuses an unknown key', async ({ tempDir: dir }) => {
    const path = join(dir, 'config.json');

    await expect(
      setConfigValue({ path, scope: 'machine', key: 'nope', text: 'x' }),
    ).rejects.toThrow('Unknown setting "nope"');
  });

  it('refuses a file that is not valid, naming the file', async ({ tempDir: dir }) => {
    const path = join(dir, 'config.json');
    await writeFile(path, JSON.stringify({ unknownThing: 1 }));

    await expect(
      setConfigValue({ path, scope: 'machine', key: 'branchPrefix', text: 'ai/' }),
    ).rejects.toThrow('unknown key "unknownThing"');
  });
});
