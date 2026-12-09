import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

// Claude Code keeps a project's sessions in a folder named after its path.
const projectFolder = (path: string) => path.replaceAll(/[^a-zA-Z0-9]/g, '-');

const sessionFile = ({ home, cwd, sessionId }: { home: string; cwd: string; sessionId: string }) =>
  join(home, '.claude', 'projects', projectFolder(cwd), `${sessionId}.jsonl`);

// Sandcastle captures a session under the repo's folder. `claude --resume` in the worktree looks
// under the worktree's, so the run's session is copied there. No captured session is no error.
export const keepSession = async ({
  sessionId,
  repo,
  worktree,
  home,
}: {
  sessionId: string;
  repo: string;
  worktree: string;
  home: string;
}) => {
  const destination = sessionFile({ home, cwd: worktree, sessionId });
  await mkdir(join(destination, '..'), { recursive: true });
  await copyFile(sessionFile({ home, cwd: repo, sessionId }), destination).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    },
  );
};
