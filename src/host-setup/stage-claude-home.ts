import { cp, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const CLAUDE_HOME_ENTRIES = ['AGENTS.md', '.claude/CLAUDE.md', '.claude/rules'] as const;

const exists = (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

// The target belongs to one process's stage root, so nothing else writes to it.
export const stageClaudeHome = async ({ home, target }: { home: string; target: string }) => {
  await mkdir(join(target, '.claude'), { recursive: true });
  for (const entry of CLAUDE_HOME_ENTRIES) {
    const source = join(home, entry);
    if (await exists(source)) {
      await cp(source, join(target, entry), { recursive: true, dereference: true });
    }
  }
};
