import { join } from 'node:path';

// /usr/bin/git and friends are xcrun shims. They need the developer folder, and a cache file they
// can write: the default sits in a folder the sandbox keeps read-only.
export const quirksEnv = ({
  developerDir,
  tmp,
}: {
  developerDir: string | null;
  tmp: string;
}): Readonly<Record<string, string>> => ({
  ...(developerDir === null ? {} : { DEVELOPER_DIR: developerDir }),
  xcrun_db: join(tmp, 'xcrun_db'),
});
