import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

// Parsed, not loaded: a GH_TOKEN meant for the sandbox must not replace the host's gh login.
export const readEnvFile = (path: string): Readonly<Record<string, string | undefined>> =>
  existsSync(path) ? parseEnv(readFileSync(path, 'utf8')) : {};
