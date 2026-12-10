import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseProjectConfig, PROJECT_FILE } from '#/config';

// The project config as written, or null when the repo has none.
export const readProjectRaw = async (repo: string): Promise<Record<string, unknown> | null> => {
  const text = await readFile(join(repo, PROJECT_FILE), 'utf8').catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') {
        return null;
      }
      throw error;
    },
  );
  return text === null ? null : (JSON.parse(text) as Record<string, unknown>);
};

// Checked before it's written, so init never leaves a config sandwright refuses.
export const writeProjectRaw = async ({
  repo,
  raw,
}: {
  repo: string;
  raw: Readonly<Record<string, unknown>>;
}) => {
  parseProjectConfig(raw);
  await writeFile(join(repo, PROJECT_FILE), `${JSON.stringify(raw, null, 2)}\n`);
};
