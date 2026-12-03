import { mkdir } from "node:fs/promises";
import { excludeSandcastleDir } from "./exclude-sandcastle-dir.js";
import { stageClaudeHome } from "./stage-claude-home.js";

export interface HostSetup {
  home: string;
  repo: string;
  claudeHome: string;
  logsDir: string;
}

export const prepareHost = async (setup: HostSetup) => {
  await excludeSandcastleDir(setup.repo);
  await stageClaudeHome({ home: setup.home, target: setup.claudeHome });
  await mkdir(setup.logsDir, { recursive: true });
};
