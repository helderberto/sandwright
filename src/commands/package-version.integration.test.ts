import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { packageVersion } from './package-version.ts';

describe('packageVersion', () => {
  it("reads sandwright's own version by default", async () => {
    const own = JSON.parse(
      await readFile(new URL('../../package.json', import.meta.url), 'utf8'),
    ) as { version: string };

    expect(await packageVersion()).toBe(own.version);
  });

  it('reads unknown when the file has no version', async ({ tempDir }) => {
    const path = join(tempDir, 'package.json');
    await writeFile(path, '{}');

    expect(await packageVersion(path)).toBe('unknown');
  });
});
