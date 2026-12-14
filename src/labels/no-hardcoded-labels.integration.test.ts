import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_LABEL_NAMES } from './constants.ts';

const SRC = fileURLToPath(new URL('..', import.meta.url));

const isSource = (file: string) =>
  file.endsWith('.ts') &&
  !file.endsWith('.test.ts') &&
  !file.endsWith('-support.ts') &&
  !relative(SRC, file).startsWith('labels') &&
  !relative(SRC, file).startsWith('test-support');

const sourceFiles = async (dir: string): Promise<readonly string[]> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) =>
      entry.isDirectory() ? sourceFiles(join(dir, entry.name)) : [join(dir, entry.name)],
    ),
  );
  return nested.flat().filter(isSource);
};

const codeOf = (text: string) =>
  text
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');

describe('label names', () => {
  it('appear in no source file outside the labels module', async () => {
    const names = Object.values(DEFAULT_LABEL_NAMES).filter(
      (name) => name !== 'refactor' && name !== 'flaky' && name !== 'chore',
    );
    const quoted = names.map((name) => new RegExp(`['\`"]${name}['\`"]`));
    const offenders = await Promise.all(
      (await sourceFiles(SRC)).map(async (file) => {
        const code = codeOf(await readFile(file, 'utf8'));
        return quoted.some((pattern) => pattern.test(code)) ? relative(SRC, file) : null;
      }),
    );

    expect(offenders.filter((file) => file !== null)).toEqual([]);
  });
});
