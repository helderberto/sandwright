import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { LoginFile } from '#/agents';
import { withFileLock } from './file-lock.ts';
import { writePrivateFile } from './write-private-file.ts';

const LOCK_SUFFIX = '.sandwright-lock';
// A run can write anything into its home. A login beyond these limits is not one Codex wrote.
const MAX_BYTES = 1_000_000;
const CLOCK_SKEW_MS = 10 * 60 * 1000;

// The only write-back error whose message is safe to log: it names a reason, never a token.
export class LoginRefusedError extends Error {}

const readHost = (path: string) => readFile(path, 'utf8').catch(() => null);

const isNewer = ({
  run,
  host,
  stamp,
}: {
  run: string;
  host: string | null;
  stamp: NonNullable<LoginFile['refreshedAt']>;
}) => {
  const runStamp = run.length > MAX_BYTES ? null : stamp(run);
  if (runStamp === null || runStamp.getTime() > Date.now() + CLOCK_SKEW_MS) {
    return false;
  }
  const hostStamp = host === null ? null : stamp(host);
  return hostStamp === null || runStamp > hostStamp;
};

const writeBack = async ({
  home,
  file,
  read,
}: {
  home: string;
  file: LoginFile;
  read: (path: string) => Promise<string | null>;
}) => {
  const stamp = file.refreshedAt;
  const run = await read(file.path);
  if (stamp === undefined || run === null) {
    return false;
  }
  const path = join(home, file.path);
  return withFileLock({
    lock: `${path}${LOCK_SUFFIX}`,
    work: async () => {
      const host = await readHost(path);
      if (!isNewer({ run, host, stamp })) {
        return false;
      }
      const refusal =
        file.loginRefusal === undefined
          ? null
          : host === null
            ? 'the host has no login'
            : file.loginRefusal({ host, run });
      if (refusal !== null) {
        throw new LoginRefusedError(
          `The run's ${file.name} is not the login on the host: ${refusal}`,
        );
      }
      await writePrivateFile({ path, content: run });
      return true;
    },
  });
};

// Puts back the login files a run refreshed, so the host keeps the newest token.
// Only a file whose own stamp is newer than the host's wins, and one run at a time decides.
// A newer file for another login throws, with no token in the message.
// Returns the names it wrote. Never names a token.
export const writeBackLoginFiles = async ({
  home,
  files,
  read,
}: {
  home: string;
  files: readonly LoginFile[];
  // The file's content in the run's home, or null when it is gone.
  read: (path: string) => Promise<string | null>;
}): Promise<readonly string[]> => {
  const written = await Promise.all(
    files.map(async (file) => ((await writeBack({ home, file, read })) ? [file.name] : [])),
  );
  return written.flat();
};
