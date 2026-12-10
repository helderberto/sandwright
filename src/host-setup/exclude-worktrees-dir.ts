import { execFileSync } from 'node:child_process';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const ENTRY = '.sandwright/worktrees/';

export const excludeWorktreesDir = async (repo: string) => {
  const gitDir = execFileSync('git', ['-C', repo, 'rev-parse', '--absolute-git-dir'], {
    encoding: 'utf8',
  }).trim();
  const exclude = join(gitDir, 'info', 'exclude');
  const current = await readFile(exclude, 'utf8').catch(() => '');
  if (current.split('\n').includes(ENTRY)) {
    return;
  }
  await mkdir(join(gitDir, 'info'), { recursive: true });
  const separator = current === '' || current.endsWith('\n') ? '' : '\n';
  await appendFile(exclude, `${separator}${ENTRY}\n`);
};
