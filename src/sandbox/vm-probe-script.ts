import { ETC_ENTRIES, SYSTEM_ENTRIES } from './constants.ts';
import type { SystemLayout } from './types.ts';
import { BWRAP_BIN } from './vm-constants.ts';

// Runs in the VM and prints what a run needs to know: the OS, Bubblewrap, node, the user's systemd
// manager and the system layout the jail will bind. One line per fact.
export const probeScript = (): string =>
  [
    'echo "os $(uname -s)"',
    `if [ -x ${BWRAP_BIN} ]; then echo "bwrap $(${BWRAP_BIN} --version)"; else echo bwrap-missing; fi`,
    `if err=$(${BWRAP_BIN} --unshare-all --die-with-parent --ro-bind / / true 2>&1); then echo userns-ok; else echo "userns-fail $(echo "$err" | tr '\\n' ' ')"; fi`,
    'if command -v node >/dev/null; then echo node-ok; else echo node-missing; fi',
    'if systemd-run --user --scope --quiet -- true >/dev/null 2>&1; then echo scope-ok; else echo scope-none; fi',
    `for d in ${SYSTEM_ENTRIES.join(' ')}; do if [ -L "$d" ]; then echo "link $d $(readlink "$d")"; elif [ -d "$d" ]; then echo "dir $d"; fi; done`,
    `for e in ${ETC_ENTRIES.join(' ')}; do if [ -e "$e" ]; then echo "etc $e"; fi; done`,
    'echo "resolv $(readlink -f /etc/resolv.conf)"',
  ].join('\n');

export interface VmFacts {
  readonly os: string;
  // Bubblewrap's version line, or null when it isn't installed.
  readonly bwrap: string | null;
  // The error when Bubblewrap can't start a jail, or null when it can.
  readonly usernsError: string | null;
  readonly node: boolean;
  // The user's systemd manager takes a scope, so cpu and memory limits can hold.
  readonly scope: boolean;
  readonly layout: SystemLayout;
}

const after = (line: string, key: string) => line.slice(key.length).trim();

export const parseProbe = (stdout: string): VmFacts => {
  const lines = stdout.split('\n').map((line) => line.trim());
  const values = (key: string) =>
    lines.filter((line) => line.startsWith(`${key} `)).map((line) => after(line, key));
  const resolv = values('resolv')[0] ?? '';
  const failed = lines.find((line) => line.startsWith('userns-fail'));
  return {
    os: values('os')[0] ?? '',
    bwrap: values('bwrap')[0] ?? null,
    usernsError: failed === undefined ? null : after(failed, 'userns-fail'),
    node: lines.includes('node-ok'),
    scope: lines.includes('scope-ok'),
    layout: {
      dirs: values('dir'),
      links: values('link').map((value) => {
        const [path = '', target = ''] = value.split(' ');
        return { path, target };
      }),
      etc: values('etc'),
      resolvConfTarget: resolv !== '' && !resolv.startsWith('/etc/') ? resolv : null,
    },
  };
};
