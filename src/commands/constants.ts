import { homedir } from 'node:os';
import { join } from 'node:path';

export const COMMAND = { run: 'run', init: 'init' } as const;

export const USAGE = `Usage:
  sandwright init                 Create .sandwright/ in the current repo
  sandwright run [brief.md...]    Run briefs (default: .sandwright/briefs/*.md)
  sandwright run --issues [n...]  Run GitHub issues: every open agent-ready issue whose blockers are closed, or the numbers given
    --repo <path> --parallel <n> --budget <2h|30m|90s|none> --iterations <n> --model <id> --sandbox <seatbelt|bwrap>`;

export const ENV_KEYS = ['CLAUDE_CODE_OAUTH_TOKEN', 'ANTHROPIC_API_KEY', 'GH_TOKEN'] as const;

const home = homedir();
const configDir = join(home, '.config', 'sandwright');

export const MACHINE_PATHS = {
  home,
  configFile: join(configDir, 'config.json'),
  envFile: join(configDir, 'env'),
  defaultSkillsDir: join(home, 'workspace', 'agent-skills'),
  claudeHome: join(home, '.cache', 'sandwright', 'claude-home'),
  logsDir: join(home, '.local', 'state', 'sandwright', 'logs'),
} as const;

// Seatbelt puts each sandbox's temp dir under the host's. macOS caps socket paths at 104 characters,
// and the default /var/folders path pushes tools like tsx past it.
export const SEATBELT_TMPDIR = '/private/tmp';
