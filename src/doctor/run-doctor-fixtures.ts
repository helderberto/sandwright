import { projectConfig } from '#/test-support';
import type { DoctorDeps, DoctorFacts, ExecResult } from './types.ts';

export const passed: ExecResult = { ok: true, stdout: 'v1\n', error: '', missing: false };

export const deps = (overrides: Partial<DoctorDeps> = {}): DoctorDeps => ({
  exec: async () => passed,
  exists: async () => true,
  isDirectory: async () => true,
  fileMode: async (path) => (path.includes('.codex') ? null : 0o100600),
  readText: async () => null,
  ensureWritableDir: async () => {},
  readEnvFile: () => ({ CLAUDE_CODE_OAUTH_TOKEN: 'token' }),
  readEngines: async () => '>=24.14',
  loadMachineConfig: async () => ({ defaults: {} }),
  loadProjectConfig: async () => projectConfig({ checks: ['npm run test'] }),
  checkCopyPaths: async () => {},
  findBriefs: async () => ['/home/me/app/.sandwright/briefs/a.md'],
  findServerTests: async () => [],
  listFiles: async () => [],
  countLeftoverWorktrees: async () => 0,
  readUsage: async () => ({
    recordedAt: '2026-12-07T14:50:00.000Z',
    fiveHour: { usedPercentage: 62, resetsAt: '2026-12-07T18:00:00.000Z' },
    sevenDay: null,
  }),
  ...overrides,
});

export const facts = (overrides: Partial<DoctorFacts> = {}): DoctorFacts => ({
  platform: 'linux',
  uid: 1000,
  user: 'me',
  headless: false,
  nodeVersion: '24.22.3',
  cores: 8,
  memoryMb: 16_384,
  hostEnv: {},
  paths: {
    home: '/home/me',
    configFile: '/home/me/.config/sandwright/config.json',
    envFile: '/home/me/.config/sandwright/env',
    logsDir: '/home/me/.local/state/sandwright/logs',
    runsDir: '/home/me/.local/state/sandwright/runs',
    controlDir: '/home/me/.local/state/sandwright/control',
    distDir: '/opt/sandwright/web/dist',
    usageFile: '/home/me/.local/state/sandwright/usage.json',
  },
  repo: '/home/me/app',
  timeoutMs: 15_000,
  now: new Date('2026-12-07T15:00:00.000Z'),
  ...overrides,
});
