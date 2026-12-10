// Root entries a system image holds. Each is bound read-only, or recreated when it is a symlink.
export const SYSTEM_ENTRIES = ['/usr', '/bin', '/sbin', '/lib', '/lib32', '/lib64'] as const;

// The only parts of /etc a command needs: TLS trust, user and host lookup, time zone, the loader.
// The rest of the host's /etc stays out of the sandbox.
export const ETC_ENTRIES = [
  '/etc/ssl',
  '/etc/ca-certificates',
  '/etc/ca-certificates.conf',
  '/etc/pki',
  '/etc/crypto-policies',
  '/etc/openssl',
  '/etc/passwd',
  '/etc/group',
  '/etc/nsswitch.conf',
  '/etc/hosts',
  '/etc/host.conf',
  '/etc/gai.conf',
  '/etc/resolv.conf',
  '/etc/protocols',
  '/etc/services',
  '/etc/localtime',
  '/etc/timezone',
  '/etc/alternatives',
  '/etc/ld.so.cache',
  '/etc/ld.so.conf',
  '/etc/ld.so.conf.d',
  '/etc/os-release',
  '/etc/inputrc',
  '/etc/terminfo',
] as const;

export const FIXED_PATH = ['/usr/local/bin', '/usr/bin', '/bin'] as const;

export const OUTPUT_TAIL_BYTES = 64 * 1024;

// A bwrap refusal that user namespaces are off, as Ubuntu 24.04's AppArmor profile causes.
export const USERNS_BLOCK = /uid map|namespace/i;

// Folders no read-only mount may expose: they hold other projects or the host's own files.
export const REFUSED_PREFIXES = ['/mnt', '/run/WSL'] as const;
