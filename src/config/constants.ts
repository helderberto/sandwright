import type { RunDefaults } from '#/shared';
import { sandboxFor } from './sandbox-for.ts';

export const BUILT_IN_DEFAULTS: RunDefaults = {
  parallel: 2,
  budgetMs: null,
  maxIterations: 10,
  model: 'claude-opus-5-5',
  sandbox: sandboxFor(process.platform),
  merge: true,
  review: true,
  reviewModel: null,
};

export const MACHINE_FILE = 'config.json';
export const PROJECT_DIR = '.sandwright';
export const PROJECT_FILE = '.sandwright/config.json';
export const PROJECT_ENV_FILE = '.sandwright/.env';
export const PROJECT_GITIGNORE = '.sandwright/.gitignore';
export const BRIEFS_DIR = '.sandwright/briefs';

export const ACCESS_KEY_PATTERN = /mount|token|secret|password|api[_-]?key|credential/i;
export const ENV_FILE_PATTERN = /^\.env(\..+)?$/;
export const ENV_TEMPLATE_PATTERN = /\.(example|sample|template)$/;
