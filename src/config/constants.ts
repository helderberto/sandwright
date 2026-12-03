import type { RunDefaults } from '#shared';

export const BUILT_IN_DEFAULTS: RunDefaults = {
  parallel: 2,
  budgetMs: null,
  maxIterations: 10,
  model: 'claude-opus-5-5',
  sandbox: 'seatbelt',
};

export const MACHINE_FILE = 'config.json';
export const PROJECT_DIR = '.sandwright';
export const PROJECT_FILE = '.sandwright/config.json';
export const BRIEFS_DIR = '.sandwright/briefs';

export const ACCESS_KEY_PATTERN = /mount|token|secret|password|api[_-]?key|credential/i;
export const ENV_FILE_PATTERN = /^\.env(\..+)?$/;
export const ENV_TEMPLATE_PATTERN = /\.(example|sample|template)$/;
