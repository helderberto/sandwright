import { it } from '#/test-support';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readProjectRaw, writeProjectRaw } from './project-raw.ts';

const configPath = (repo: string) => join(repo, '.sandwright', 'config.json');

describe('project raw config', () => {
  it('reads the config as written, and null when there is none', async ({ tempDir: repo }) => {
    expect(await readProjectRaw(repo)).toBeNull();

    await mkdir(join(repo, '.sandwright'));
    await writeFile(configPath(repo), '{"setup":["a"]}');

    expect(await readProjectRaw(repo)).toEqual({ setup: ['a'] });
  });

  it('writes a config sandwright accepts', async ({ tempDir: repo }) => {
    await mkdir(join(repo, '.sandwright'));

    await writeProjectRaw({ repo, raw: { setup: ['a'] } });

    expect(JSON.parse(await readFile(configPath(repo), 'utf8'))).toEqual({ setup: ['a'] });
  });

  it('refuses a config sandwright would reject, leaving the file alone', async ({
    tempDir: repo,
  }) => {
    await mkdir(join(repo, '.sandwright'));
    await writeFile(configPath(repo), '{}');

    await expect(writeProjectRaw({ repo, raw: { setup: 3 } })).rejects.toThrow();
    expect(await readFile(configPath(repo), 'utf8')).toBe('{}');
  });
});
