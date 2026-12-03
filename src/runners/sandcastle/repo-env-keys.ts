import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const keyOf = (line: string) => {
  const trimmed = line.trim();
  const eq = trimmed.indexOf('=');
  if (trimmed === '' || trimmed.startsWith('#') || eq === -1) {
    return [];
  }
  return [trimmed.slice(0, eq).trim()];
};

// Sandcastle passes every key of <repo>/.sandcastle/.env into the sandbox, taking an empty one's
// value from the host. Read the keys as it does, so each can be blanked.
export const repoEnvKeys = (repo: string): readonly string[] => {
  const file = join(repo, '.sandcastle', '.env');
  return existsSync(file) ? readFileSync(file, 'utf8').split('\n').flatMap(keyOf) : [];
};
