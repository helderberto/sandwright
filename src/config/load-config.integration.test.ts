import { it } from '#/test-support';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loadConfig } from './load-config.ts';

describe('loadConfig', () => {
  it("reads the machine file and the repo's .sandwright/config.json", async ({ tempDir: dir }) => {
    await mkdir(join(dir, '.sandwright'));
    const machinePath = join(dir, 'config.json');
    await writeFile(machinePath, JSON.stringify({ skillsDir: '/s' }));
    await writeFile(join(dir, '.sandwright', 'config.json'), JSON.stringify({ setup: ['npm ci'] }));

    await expect(loadConfig({ machinePath, repo: dir })).resolves.toEqual({
      machine: { skillsDir: '/s', defaults: {} },
      project: { setup: ['npm ci'], copyToWorktree: [], env: {}, defaults: {} },
    });
  });

  it('treats missing files as empty', async ({ tempDir: dir }) => {
    await mkdir(join(dir, '.sandwright'));
    await expect(loadConfig({ machinePath: join(dir, 'none.json'), repo: dir })).resolves.toEqual({
      machine: { defaults: {} },
      project: { setup: [], copyToWorktree: [], env: {}, defaults: {} },
    });
  });

  it('names the file when its JSON is broken', async ({ tempDir: dir }) => {
    await mkdir(join(dir, '.sandwright'));
    await writeFile(join(dir, '.sandwright', 'config.json'), '{ nope');

    await expect(loadConfig({ machinePath: join(dir, 'none.json'), repo: dir })).rejects.toThrow(
      '.sandwright/config.json',
    );
  });
});
