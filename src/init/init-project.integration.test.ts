import { it } from '#/test-support';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { initProject } from './init-project.ts';

describe('initProject', () => {
  it('creates .sandwright with a config, a .gitignore for its .env and an example brief, and lists what it wrote', async ({
    tempDir: repo,
  }) => {
    const written = await initProject(repo);

    expect(written).toEqual([
      '.sandwright/config.json',
      '.sandwright/.gitignore',
      '.sandwright/briefs/example.md',
    ]);
    expect(await readFile(join(repo, '.sandwright', '.gitignore'), 'utf8')).toBe('.env\n');
    expect(JSON.parse(await readFile(join(repo, '.sandwright', 'config.json'), 'utf8'))).toEqual({
      setup: [],
      checks: [],
      defaults: {},
    });
    expect(await readFile(join(repo, '.sandwright', 'briefs', 'example.md'), 'utf8')).toContain(
      '<promise>COMPLETE</promise>',
    );
  });

  it('writes an example brief that works in any repo, without skills or placeholders', async ({
    tempDir: repo,
  }) => {
    await initProject(repo);

    const brief = await readFile(join(repo, '.sandwright', 'briefs', 'example.md'), 'utf8');

    expect(brief).toContain('README');
    expect(brief).not.toMatch(/(^|\s)\/\w/);
    expect(brief).not.toMatch(/<(?!\/?promise>)[^>]*>/);
  });

  it('refuses to overwrite an existing .sandwright folder', async ({ tempDir: repo }) => {
    await mkdir(join(repo, '.sandwright'));
    await writeFile(join(repo, '.sandwright', 'config.json'), '{}');

    await expect(initProject(repo)).rejects.toThrow('.sandwright/ already exists');
  });
});
