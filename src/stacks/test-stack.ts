import type { Stack } from '#/shared';

// A stack with nothing set, for tests to override.
export const stack = (overrides: Partial<Stack> = {}): Stack => ({
  name: 'x',
  markers: [],
  setup: [],
  checks: [],
  cache: {},
  env: {},
  toolchainPaths: [],
  toolchainEnv: {},
  requires: [],
  installHint: '',
  ...overrides,
});
