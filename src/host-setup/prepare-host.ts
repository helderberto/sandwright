import { mkdir } from 'node:fs/promises';
import { stageGuardHook } from '#/guards';
import { excludeWorktreesDir } from './exclude-worktrees-dir.ts';
import { stageClaudeHome } from './stage-claude-home.ts';

export interface HostSetup {
  home: string;
  repo: string;
  claudeHome: string;
  logsDir: string;
}

export const prepareHost = async (setup: HostSetup) => {
  await excludeWorktreesDir(setup.repo);
  await stageClaudeHome({ home: setup.home, target: setup.claudeHome });
  await stageGuardHook(setup.claudeHome);
  await mkdir(setup.logsDir, { recursive: true });
};
