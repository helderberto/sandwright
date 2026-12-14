// sandwright's own sandbox module, the only one: Seatbelt on macOS, Bubblewrap on Linux.
export const SANDBOX = { sandwright: 'sandwright' } as const;

export const SANDBOXES = Object.values(SANDBOX);

// Names of the sandboxes that ran through Sandcastle, which sandwright no longer has.
export const REMOVED_SANDBOXES = ['seatbelt', 'bwrap', 'sandcastle'] as const;

export const AGENT = { claudeCode: 'claude-code', codex: 'codex', opencode: 'opencode' } as const;

export const AGENTS = Object.values(AGENT);

export type AgentName = (typeof AGENT)[keyof typeof AGENT];

// Where branches start unless branchPrefix says otherwise. Runs from before that setting used it.
export const DEFAULT_BRANCH_PREFIX = 'sandwright/';

// Token shapes, each matched whole: the body runs on through dashes, so none is half masked.
const SECRET_SHAPES = [
  // Anthropic and OpenAI keys, GitHub tokens, Slack bot and user tokens.
  String.raw`\b(?:sk-ant-|sk-|gh[oprsu]_|github_pat_|xox[bp]-)[\w-]+`,
  // Other Slack tokens start their body with digits, so a hug (xoxo-) doesn't match.
  String.raw`\bxox[aors]-\d[\w-]+`,
  String.raw`\bnpm_[A-Za-z0-9]{36}\b`,
  // Stripe live secret and restricted keys.
  String.raw`\b[rs]k_live_[0-9A-Za-z]{10,}`,
  // Google API keys.
  String.raw`\bAIza[0-9A-Za-z_-]{35}`,
  // JWTs: base64url JSON header, payload and signature.
  String.raw`\beyJ[\w-]+\.[\w-]+\.[\w-]+`,
  String.raw`\bAKIA[0-9A-Z]{16}\b`,
  '-----BEGIN [A-Z ]*PRIVATE KEY-----',
];

export const SECRET_PATTERN = new RegExp(SECRET_SHAPES.join('|'));

// Errors from a broken sandbox or a missing mount, which doctor can explain.
export const SETUP_ERROR_PATTERN = /bwrap|bubblewrap|sandbox-exec|user namespace|hostPath/i;

// Shorter values would match ordinary text by chance.
export const MIN_SECRET_LENGTH = 8;

export const RUN_STATUS = {
  queued: 'queued',
  running: 'running',
  // Stopped at the agent's plan limit, waiting for it to reset.
  paused: 'paused',
  done: 'done',
  incomplete: 'incomplete',
  // The agent said it can't finish without a person, and why.
  blocked: 'blocked',
  failed: 'failed',
  stopped: 'stopped',
  interrupted: 'interrupted',
  // The batch's budget ran out before it started. Its task is ready for the next batch.
  notStarted: 'not-started',
} as const;

// Statuses whose sandwright run process still has the job: it may yet start, or is working.
export const LIVE_STATUSES: readonly string[] = [
  RUN_STATUS.queued,
  RUN_STATUS.running,
  RUN_STATUS.paused,
];

// What started a run. Records written before origins have none.
export const RUN_ORIGIN = {
  issue: 'issue',
  brief: 'brief',
  pr: 'pr',
  watch: 'watch',
  retry: 'retry',
  continue: 'continue',
  resume: 'resume',
} as const;

export const RUN_ORIGINS = Object.values(RUN_ORIGIN);

// Why an agent pass started: the run's first, a check that failed, the reviewer's findings,
// or a continued run's first.
export const PASS_REASON = {
  first: 'first',
  checkFailed: 'check-failed',
  reviewChanges: 'review-changes',
  continue: 'continue',
  handoff: 'handoff',
} as const;

// The passes that redo work: a failed check or the reviewer's findings sent the agent back.
export const REWORK_REASONS: readonly string[] = [
  PASS_REASON.checkFailed,
  PASS_REASON.reviewChanges,
];

// Why a pass ended: the agent said done, a check failed, its context filled, its passes ran out,
// the agent said it was blocked, or it hit its own cap.
export const PASS_END = {
  done: 'done',
  checkFailed: 'check-failed',
  handoff: 'handoff',
  outOfPasses: 'out-of-passes',
  blocked: 'blocked',
  capped: 'capped',
} as const;

// The format of a run file, which is the run record. Bumped when a field changes meaning.
export const RUN_FILE_VERSION = 1;

// Why a failing test file counts as flaky: it passed when rerun alone, or failed on the base commit too.
export const FLAKY_HOW = {
  passedAlone: 'passed alone',
  failedOnBase: 'failed on the base commit',
} as const;

// The run's handoff note, in its worktree. Agents commit it; sandwright drops it before a merge.
export const HANDOFF_NOTE = '.sandwright/handoff.md';

// Why the run before this one, or the attempt before a plan limit, ended.
export const EARLIER_END = {
  checkFailed: 'check-failed',
  reviewNotPassed: 'review-not-passed',
  outOfPasses: 'out-of-passes',
  idle: 'idle',
  budget: 'budget',
  planLimit: 'plan-limit',
  restart: 'restart',
  stopped: 'stopped',
  failed: 'failed',
  done: 'done',
  blocked: 'blocked',
} as const;

export const REVIEW_VERDICT = { approve: 'approve', changes: 'changes' } as const;

// What a running run is doing. Phases are part of running, not statuses of their own.
export const RUN_PHASE = {
  setup: 'setup',
  working: 'working',
  checking: 'checking',
  reviewing: 'reviewing',
  // Held back by a check slot or the machine's load.
  waiting: 'waiting',
} as const;

// Why a queued run waits: its batch's --parallel, the machine-wide maxAgents cap,
// an area another run in its batch holds, or an area an open sandwright pull request holds.
export const WAIT_REASON = {
  parallel: 'parallel',
  machine: 'machine',
  area: 'area',
  pull: 'pull',
  preflight: 'preflight',
} as const;

// The project's own config. It names the checks, so a change to it is a change to the checks.
export const PROJECT_FILE = '.sandwright/config.json';

// The risk tiers by path. Agents never edit it, and a change to it always waits for a person.
export const POLICY_FILE = '.sandwright/policy.json';

// Starts why a pull request is left open for a person under the risk tiers.
export const WAITING_FOR_HUMAN = 'Waiting for a human: ';

// ESLint's record of old violations. An agent may only tighten it, never loosen it.
export const SUPPRESSIONS_FILE = 'eslint-suppressions.json';

// The scripts a project checks with when its config sets none, the fast failure first.
export const CHECK_SCRIPTS = ['typecheck', 'test'] as const;

// The config files of the tools a check may run, by the word that names the tool in a command.
export const CHECK_TOOL_CONFIGS: Readonly<Record<string, readonly string[]>> = {
  vitest: ['**/vitest.config.*', '**/vitest.workspace.*', '**/vite.config.*'],
  jest: ['**/jest.config.*'],
  eslint: ['**/eslint.config.*', '**/.eslintrc*'],
  tsc: ['**/tsconfig*.json'],
  prettier: ['**/.prettierrc*', '**/prettier.config.*'],
};
