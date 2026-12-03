import { mkdir, stat, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import {
  BRIEFS_DIR,
  PROJECT_DIR,
  PROJECT_ENV_FILE,
  PROJECT_FILE,
  PROJECT_GITIGNORE,
} from '#/config';
import { EXAMPLE_BRIEF, STARTER_CONFIG } from './constants.ts';

const EXAMPLE_BRIEF_FILE = `${BRIEFS_DIR}/example.md`;

export const initProject = async (repo: string) => {
  const exists = await stat(join(repo, PROJECT_DIR)).then(
    () => true,
    () => false,
  );
  if (exists) {
    throw new Error(`${PROJECT_DIR}/ already exists in ${repo}`);
  }
  await mkdir(join(repo, BRIEFS_DIR), { recursive: true });
  await writeFile(join(repo, PROJECT_FILE), `${JSON.stringify(STARTER_CONFIG, null, 2)}\n`);
  await writeFile(join(repo, PROJECT_GITIGNORE), `${basename(PROJECT_ENV_FILE)}\n`);
  await writeFile(join(repo, EXAMPLE_BRIEF_FILE), EXAMPLE_BRIEF);
  return [PROJECT_FILE, PROJECT_GITIGNORE, EXAMPLE_BRIEF_FILE];
};
