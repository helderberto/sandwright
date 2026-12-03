import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { repoEnvKeys } from './repo-env-keys.ts';

describe('repoEnvKeys', () => {
  it("lists the keys of the repo's .sandcastle/.env, the way Sandcastle reads them", async ({
    tempDir,
  }) => {
    await mkdir(join(tempDir, '.sandcastle'));
    await writeFile(
      join(tempDir, '.sandcastle', '.env'),
      '# tokens\nGH_TOKEN=ghp_x\n  AWS_SECRET_ACCESS_KEY=\nexport NPM_TOKEN = "y"\nNOT A PAIR\n',
    );

    expect(repoEnvKeys(tempDir)).toEqual(['GH_TOKEN', 'AWS_SECRET_ACCESS_KEY', 'export NPM_TOKEN']);
  });

  it('finds none when the repo has no .sandcastle/.env', ({ tempDir }) => {
    expect(repoEnvKeys(tempDir)).toEqual([]);
  });
});
