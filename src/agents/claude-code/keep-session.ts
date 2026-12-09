import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

// Claude Code keeps a project's sessions in a folder named after its path.
const projectFolder = (path: string) => path.replaceAll(/[^a-zA-Z0-9]/g, '-');

const sessionFile = ({
  home,
  worktree,
  sessionId,
}: {
  home: string;
  worktree: string;
  sessionId: string;
}) => join(home, '.claude', 'projects', projectFolder(worktree), `${sessionId}.jsonl`);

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
  const destination = sessionFile({ home: to, worktree, sessionId });
  await mkdir(join(destination, '..'), { recursive: true });
  await copyFile(sessionFile({ home: from, worktree, sessionId }), destination).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    },
  );
};
