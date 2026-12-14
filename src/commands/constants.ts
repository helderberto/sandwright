import { homedir } from 'node:os';
import { join } from 'node:path';

export const COMMAND = {
  run: 'run',
  init: 'init',
  add: 'add',
  dashboard: 'dashboard',
  doctor: 'doctor',
  health: 'health',
  clean: 'clean',
  mcp: 'mcp',
  runs: 'runs',
  status: 'status',
  stop: 'stop',
  retry: 'retry',
  continue: 'continue',
  discard: 'discard',
  revert: 'revert',
  resolve: 'resolve',
  unresolve: 'unresolve',
  resume: 'resume',
  service: 'service',
  watch: 'watch',
  triage: 'triage',
  statusline: 'statusline',
  completion: 'completion',
  queue: 'queue',
  eval: 'eval',
  labels: 'labels',
  config: 'config',
  update: 'update',
} as const;

export const HELP_ARGS = ['--help', '-h', 'help'] as const;

const home = homedir();
const configDir = join(home, '.config', 'sandwright');

export const MACHINE_PATHS = {
  home,
  configFile: join(configDir, 'config.json'),
  envFile: join(configDir, 'env'),
  // One folder per sandwright process, holding its staged Claude home and skills.
  stageDir: join(home, '.cache', 'sandwright', 'stage'),
  logsDir: join(home, '.local', 'state', 'sandwright', 'logs'),
  runsDir: join(home, '.local', 'state', 'sandwright', 'runs'),
  // Requests to a running batch, such as stopping one job, one file per run.
  controlDir: join(home, '.local', 'state', 'sandwright', 'control'),
  // One file per agent running, across every batch, when maxAgents caps them.
  slotsDir: join(home, '.local', 'state', 'sandwright', 'slots'),
  // One file per run executing its checks, across every batch, capped by maxChecks.
  checkSlotsDir: join(home, '.local', 'state', 'sandwright', 'check-slots'),
  // The latest preflight result per repo, base sha and checks, and the lock of the one running.
  preflightDir: join(home, '.local', 'state', 'sandwright', 'preflight'),
  // Each batch's plan, saved as it goes, for sandwright resume.
  batchesDir: join(home, '.local', 'state', 'sandwright', 'batches'),
  // One file per agent and login while its plan limit pauses runs, across every batch.
  pausesDir: join(home, '.local', 'state', 'sandwright', 'pauses'),
  // The Claude plan usage sandwright statusline last recorded.
  usageFile: join(home, '.local', 'state', 'sandwright', 'usage.json'),
  // Each repo's ready issues in run order, as a watch or sandwright runs --next last read them.
  queuesDir: join(home, '.local', 'state', 'sandwright', 'queues'),
  // Each repo's batches waiting their turn, one file per batch, and the lock its runner holds.
  batchQueueDir: join(home, '.local', 'state', 'sandwright', 'batch-queue'),
  // One empty file per run event the lessons memory has handled.
  lessonsDir: join(home, '.local', 'state', 'sandwright', 'lessons'),
  // Refused remote requests, pairings and revocations, one JSON line each. Rotates at a size cap.
  accessLogFile: join(home, '.local', 'state', 'sandwright', 'access.log'),
  // Each paired device, with only a hash of its session token. Mode 600.
  devicesFile: join(home, '.local', 'state', 'sandwright', 'devices.json'),
  // The open pairing window, with only a hash of its code. Mode 600.
  pairingFile: join(home, '.local', 'state', 'sandwright', 'pairing.json'),
} as const;

export { BUDGET_GRACE_MS, DEFAULT_POLL_MS, PULL_HOLD_POLL_MS } from './timing-constants.ts';
