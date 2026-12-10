import { it } from '#/test-support';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readRepoFacts } from './read-repo-facts.ts';

describe('readRepoFacts', () => {
  it('lists files under the repo, skips dependency folders, and reads the files it parses', async ({
    tempDir: repo,
  }) => {
    await mkdir(join(repo, 'apps', 'web'), { recursive: true });
    await mkdir(join(repo, 'node_modules', 'x'), { recursive: true });
    await writeFile(join(repo, 'package.json'), '{"name":"a"}');
    await writeFile(join(repo, '.env.example'), 'A=1\n');
    await writeFile(join(repo, 'Makefile'), 'test:\n');
    await writeFile(join(repo, 'apps', 'web', 'package.json'), '{}');
    await writeFile(join(repo, 'node_modules', 'x', 'package.json'), '{}');

    const facts = await readRepoFacts(repo);

    expect(facts.files.toSorted()).toEqual([
      '.env.example',
      'Makefile',
      'apps/web/package.json',
      'package.json',
    ]);
    expect(facts.contents).toEqual({
      'package.json': '{"name":"a"}',
      Makefile: 'test:\n',
      '.env.example': 'A=1\n',
    });
  });
});
