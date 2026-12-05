import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { readEnvFile } from './read-env-file.ts';

describe('readEnvFile', () => {
  it('parses the file without loading it into the process', async ({ tempDir }) => {
    const path = join(tempDir, 'env');
    await writeFile(path, 'SANDWRIGHT_TEST_KEY=value\n');

    expect(readEnvFile(path)).toEqual({ SANDWRIGHT_TEST_KEY: 'value' });
    expect(process.env.SANDWRIGHT_TEST_KEY).toBeUndefined();
  });

  it('reads a missing file as empty', ({ tempDir }) => {
    expect(readEnvFile(join(tempDir, 'none'))).toEqual({});
  });
});
