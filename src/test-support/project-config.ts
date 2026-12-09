import type { ProjectConfig } from '#/config';
import { DEFAULT_LABEL_NAMES } from '#/labels';

// A valid project config with nothing set, for tests that read a few fields of it.
export const projectConfig = (overrides: Partial<ProjectConfig> = {}): ProjectConfig => ({
  setup: [],
  beforeRun: [],
  afterRun: [],
  checks: null,
  copyToWorktree: [],
  env: {},
  defaults: {},
  triage: { trustedAuthors: [] },
  failFirst: true,
  testFiles: [],
  testCommand: null,
  notes: 'issue-and-pr',
  labels: DEFAULT_LABEL_NAMES,
  settings: {},
  ...overrides,
});
