import { copyFile, lstat, mkdir, realpath } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { isSessionId } from '#/shared';

// Claude Code keeps a project's sessions in a folder named after its path.
const projectFolder = (path: string) => path.replaceAll(/[^a-zA-Z0-9]/g, '-');

const sessionFolder = ({ home, worktree }: { home: string; worktree: string }) =>
  join(home, '.claude', 'projects', projectFolder(worktree));

const missing = (error: NodeJS.ErrnoException) => {
  if (error.code !== 'ENOENT') {
    throw error;
  }
  return undefined;
};

// The box's home is agent-controlled: refuse anything that isn't a plain file inside it.
const safeSource = async ({
  folder,
  file,
  home,
}: {
  folder: string;
  file: string;
  home: string;
}) => {
  const info = await lstat(file).catch(missing);
  if (info === undefined) {
    return undefined;
  }
  if (!info.isFile()) {
    throw new Error(`session file is not a regular file: ${file}`);
  }
  const [realHome, realFolder] = await Promise.all([realpath(home), realpath(folder)]);
  if (!realFolder.startsWith(`${realHome}${sep}`)) {
    throw new Error(`session folder is outside the private home: ${folder}`);
  }
  return file;
};

// The agent ran in the worktree, so its session sits under the sandbox's private home. The host's
// home gets a copy, where `claude --resume` in the worktree looks. No session is no error.
export const keepSession = async ({
  sessionId,
  worktree,
  from,
  to,
}: {
  sessionId: string;
  worktree: string;
  from: string;
  to: string;
}) => {
  if (!isSessionId(sessionId)) {
    throw new Error(`not a session id: ${sessionId}`);
  }
  const folder = sessionFolder({ home: from, worktree });
  const source = await safeSource({
    folder,
    file: join(folder, `${sessionId}.jsonl`),
    home: from,
  });
  if (source === undefined) {
    return;
  }
  const target = sessionFolder({ home: to, worktree });
  await mkdir(target, { recursive: true });
  await copyFile(source, join(target, `${sessionId}.jsonl`));
};
