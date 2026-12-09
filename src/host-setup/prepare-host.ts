import { mkdir } from 'node:fs/promises';
import type { LoginFile } from '#/agents';
import { stageGuardHook } from '#/guards';
import { excludeSandcastleDir } from './exclude-sandcastle-dir.ts';
import { stageClaudeHome } from './stage-claude-home.ts';
import { loginHomeOf, stageLoginFiles } from './stage-login-files.ts';

export interface HostSetup {
  home: string;
  repo: string;
  claudeHome: string;
  logsDir: string;
  loginFiles: readonly LoginFile[];
}

export const prepareHost = async (setup: HostSetup) => {
  await excludeSandcastleDir(setup.repo);
  await stageClaudeHome({ home: setup.home, target: setup.claudeHome });
  await stageGuardHook(setup.claudeHome);
  await stageLoginFiles({
    home: setup.home,
    files: setup.loginFiles,
    target: loginHomeOf(setup.claudeHome),
  });
  await mkdir(setup.logsDir, { recursive: true });
};
