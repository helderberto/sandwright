import { randomUUID } from 'node:crypto';
import { cp, mkdir, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';

const CLAUDE_HOME_ENTRIES = ['AGENTS.md', '.claude/CLAUDE.md', '.claude/rules'] as const;

const exists = (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

const ignoreCode =
  (...codes: readonly string[]) =>
  (error: NodeJS.ErrnoException) => {
    if (!codes.includes(error.code ?? '')) {
      throw error;
    }
  };

const copyEntries = async ({ home, dir }: { home: string; dir: string }) => {
  await mkdir(join(dir, '.claude'), { recursive: true });
  for (const entry of CLAUDE_HOME_ENTRIES) {
    const source = join(home, entry);
    if (await exists(source)) {
      await cp(source, join(dir, entry), { recursive: true, dereference: true });
    }
  }
};

// Runs started together stage the same target, so each copies aside and swaps it in by rename.
export const stageClaudeHome = async ({ home, target }: { home: string; target: string }) => {
  const fresh = `${target}.${randomUUID()}`;
  const stale = `${target}.${randomUUID()}.old`;
  await copyEntries({ home, dir: fresh });
  await rename(target, stale).catch(ignoreCode('ENOENT'));
  await rename(fresh, target).catch(ignoreCode('ENOTEMPTY', 'EEXIST'));
  await Promise.all([
    rm(fresh, { recursive: true, force: true }),
    rm(stale, { recursive: true, force: true }),
  ]);
};
