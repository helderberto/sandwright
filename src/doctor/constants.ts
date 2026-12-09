export const CHECK_STATUS = { ok: 'ok', warn: 'warn', fail: 'fail' } as const;

export const SYMBOLS = { ok: '✓', warn: '!', fail: '✗' } as const;

export const COLORS = { ok: 'green', warn: 'yellow', fail: 'red' } as const;

// Long enough for `gh auth status` over a slow network, short enough that doctor never hangs.
export const CHECK_TIMEOUT_MS = 15_000;
export const EXEC_TIMEOUT_MS = 10_000;

export const MIN_MACOS = 14;
export const SANDBOX_EXEC = '/usr/bin/sandbox-exec';

// The smallest sandbox bwrap can start: it fails where unprivileged user namespaces are off.
export const BWRAP_SMOKE_ARGS = [
  '--ro-bind',
  '/',
  '/',
  '--dev',
  '/dev',
  '--proc',
  '/proc',
  'true',
] as const;

// Group and others: an env file with any of these bits set is readable beyond its owner.
export const SHARED_MODE_BITS = 0o077;

// A plan login nobody refreshed for this long has probably lost its refresh token.
export const LOGIN_STALE_DAYS = 30;

export const LINKS = {
  claude: 'https://docs.claude.com/en/docs/claude-code',
  gh: 'https://cli.github.com',
  bwrap: 'https://github.com/containers/bubblewrap',
} as const;

export const DOCTOR_HINT = 'Run `sandwright doctor` to check your setup.';

export const DASHBOARD_INDEX = 'index.html';
