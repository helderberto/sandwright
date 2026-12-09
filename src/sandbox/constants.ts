// Root entries a system image holds. Each is bound read-only, or recreated when it is a symlink.
export const SYSTEM_ENTRIES = [
  '/usr',
  '/bin',
  '/sbin',
  '/lib',
  '/lib32',
  '/lib64',
  '/etc',
] as const;

export const FIXED_PATH = ['/usr/local/bin', '/usr/bin', '/bin'] as const;

export const OUTPUT_TAIL_BYTES = 64 * 1024;

// A bwrap refusal that user namespaces are off, as Ubuntu 24.04's AppArmor profile causes.
export const USERNS_BLOCK = /uid map|namespace/i;

// Folders no read-only mount may expose: they hold other projects or the host's own files.
export const REFUSED_PREFIXES = ['/mnt', '/run/WSL'] as const;
