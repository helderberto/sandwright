// The oldest Darwin the profile language here is tested on: macOS 14.
export const MIN_DARWIN = 23;

export const SANDBOX_EXEC = '/usr/bin/sandbox-exec';

// A sandbox inside a sandbox: the second apply fails, which is how the probe notices nesting.
export const SEATBELT_NESTED_ARGS = "-p '(version 1)(allow default)' /usr/bin/true";

// Rules adapted from Apple's sandbox profile language and from OpenAI Codex's open Seatbelt
// policy (Apache-2.0, github.com/openai/codex, codex-rs/core/src/seatbelt_base_policy.sbpl).
export const BASE_RULES = `(allow process-exec)
(allow process-fork)
(allow signal (target same-sandbox))
(allow process-info* (target same-sandbox))
(allow file-read-metadata)
(allow file-read* (literal "/"))
(allow file-write-data (literal "/dev/null") (literal "/dev/zero") (literal "/dev/dtracehelper"))
(allow file-read* file-write* file-ioctl (literal "/dev/tty") (literal "/dev/ptmx"))
(allow file-ioctl (literal "/dev/dtracehelper"))
(allow pseudo-tty)
(allow ipc-posix-shm-read* (ipc-posix-name-prefix "apple.cfprefs."))
(allow ipc-posix-shm-read-data (ipc-posix-name "apple.shm.notification_center"))
(allow user-preference-read (preference-domain "kCFPreferencesAnyApplication"))`;

// What every command reads of the system. Nothing under /Users, /Volumes or the host's own folders.
export const SYSTEM_READS = [
  '/usr',
  '/bin',
  '/sbin',
  '/System',
  '/opt/homebrew',
  '/Library/Apple',
  '/Library/Frameworks',
  '/Library/Preferences/Logging',
  '/Library/Preferences/com.apple.networkd.plist',
  '/private/etc/ssl',
  '/private/etc/passwd',
  '/private/etc/group',
  '/private/etc/hosts',
  '/private/etc/resolv.conf',
  '/private/etc/localtime',
  '/private/etc/protocols',
  '/private/etc/services',
  '/private/var/db/timezone',
  '/private/var/db/dyld',
  '/private/var/db/xcode_select_link',
  '/private/var/select',
  '/dev',
] as const;

// A short list. Never kern.proc.all: it would show the host's process table.
export const SYSCTLS = [
  'hw.activecpu',
  'hw.ncpu',
  'hw.physicalcpu',
  'hw.logicalcpu',
  'hw.memsize',
  'hw.pagesize',
  'hw.pagesize_compat',
  'hw.cpufrequency',
  'hw.machine',
  'hw.model',
  'hw.byteorder',
  'hw.cachelinesize',
  'hw.l1dcachesize',
  'hw.l2cachesize',
  'kern.hostname',
  'kern.osrelease',
  'kern.ostype',
  'kern.osversion',
  'kern.osproductversion',
  'kern.osvariant_status',
  'kern.iossupportversion',
  'kern.ngroups',
  'kern.version',
  'kern.argmax',
  'kern.maxfilesperproc',
  'kern.secure_kernel',
  'vm.loadavg',
] as const;

export const SYSCTL_PREFIXES = ['hw.optional.', 'hw.perflevel', 'net.routetable'] as const;

// Mach services every command needs: logging, user lookup, DNS and TLS trust.
export const MACH_SERVICES = [
  'com.apple.logd',
  'com.apple.system.logger',
  'com.apple.system.notification_center',
  'com.apple.system.opendirectoryd.libinfo',
  'com.apple.system.opendirectoryd.membership',
  'com.apple.dnssd.service',
  'com.apple.SystemConfiguration.configd',
  'com.apple.trustd.agent',
  'com.apple.trustd',
  'com.apple.TrustEvaluationAgent',
  'com.apple.cfprefsd.daemon',
  'com.apple.cfprefsd.agent',
  'com.apple.analyticsd',
] as const;

// A trailing `*` makes the name a prefix. No other `*`, so a bare one is refused.
export const MACH_NAME = /^[A-Za-z0-9._-]+\*?$/;

// An IOKit user-client class name: no wildcard, so each class is named.
export const IOKIT_CLASS = /^[A-Za-z0-9_.]+$/;

// Container engines hand out the host's root to whoever reaches their socket.
export const ENGINE_SOCKETS = [
  '/docker(\\.sock)?$',
  '/podman(\\.sock)?$',
  '/podman/.*\\.sock$',
  '/\\.(local/share|config)/containers/.*\\.sock$',
  '/containerd\\.sock$',
  '/(colima|lima|orbstack|\\.rd)/.*\\.sock$',
  '/var/run/(docker|podman)',
] as const;
