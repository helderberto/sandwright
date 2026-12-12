import { GROVE_THEMES } from './grove-themes.ts';
import { SANDBOX, type RunDefaults } from '#/shared';

export const BUILT_IN_DEFAULTS: RunDefaults = {
  agent: 'claude-code',
  parallel: 2,
  budgetMs: null,
  maxIterations: 10,
  model: 'claude-opus-5-5',
  sandbox: SANDBOX.sandwright,
  merge: true,
  review: true,
  reviewModel: null,
};

// A plan limit that resets further away than this hands a run to the next agent in its chain.
export const DEFAULT_FALLBACK_AFTER_MS = 30 * 60_000;

// Files a run adds or changes that count as its tests, for the fail-first step.
export const DEFAULT_TEST_FILES: readonly string[] = [
  '**/*.test.*',
  '**/*.spec.*',
  '**/*_test.*',
  '**/test_*.*',
];

// Stands for the test files in testCommand, quoted for the shell.
export const FILES_PLACEHOLDER = '{files}';

export const MACHINE_FILE = 'config.json';
export const PROJECT_DIR = '.sandwright';
export { PROJECT_FILE } from '#/shared';
export const PROJECT_ENV_FILE = '.sandwright/.env';
export const PROJECT_GITIGNORE = '.sandwright/.gitignore';
export const BRIEFS_DIR = '.sandwright/briefs';

export const ACCESS_KEY_PATTERN = /mount|token|secret|password|api[_-]?key|credential/i;
export const ENV_FILE_PATTERN = /^\.env(\..+)?$/;
export const ENV_TEMPLATE_PATTERN = /\.(example|sample|template)$/;

// The dashboard's palette ids. The dashboard's own list in web/src/lib/palettes.ts must match.
export const DASHBOARD_THEMES = [
  'sand',
  'graphite',
  'high-contrast',
  'nord',
  'catppuccin',
  'solarized',
  'gruvbox',
  'rose-pine',
  'tokyo-night',
  'dracula',
  ...GROVE_THEMES,
] as const;
