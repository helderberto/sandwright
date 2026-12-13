import { USERNS_BLOCK } from './constants.ts';

// The smallest sandbox a run starts: it fails where unprivileged user namespaces are off.
export const BWRAP_PROBE_ARGS = [
  '--unshare-all',
  '--die-with-parent',
  '--ro-bind',
  '/',
  '/',
  'true',
] as const;

const INSTALL_BY_FAMILY: readonly { readonly ids: readonly string[]; readonly command: string }[] =
  [
    { ids: ['debian', 'ubuntu'], command: 'sudo apt install bubblewrap' },
    { ids: ['fedora', 'rhel', 'centos'], command: 'sudo dnf install bubblewrap' },
    { ids: ['arch'], command: 'sudo pacman -S bubblewrap' },
    { ids: ['alpine'], command: 'sudo apk add bubblewrap' },
  ];

const idsOf = (osRelease: string): readonly string[] =>
  osRelease
    .split('\n')
    .filter((line) => line.startsWith('ID=') || line.startsWith('ID_LIKE='))
    .flatMap((line) =>
      line
        .slice(line.indexOf('=') + 1)
        .replaceAll('"', '')
        .split(/\s+/),
    );

// The install command for the distro an /etc/os-release names.
export const installCommand = (osRelease: string): string => {
  const ids = idsOf(osRelease);
  return (
    INSTALL_BY_FAMILY.find((family) => family.ids.some((id) => ids.includes(id)))?.command ??
    "install your distro's bubblewrap package"
  );
};

export interface BwrapFailure {
  readonly error: string;
  readonly fix: string;
}

const APPARMOR_FIX =
  'allow unprivileged user namespaces: on Ubuntu 24.04+ run sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0, or add an AppArmor profile for bwrap';

export const describeBwrapFailure = (error: string): BwrapFailure => ({
  error,
  fix: USERNS_BLOCK.test(error)
    ? APPARMOR_FIX
    : 'run bwrap --unshare-all --ro-bind / / true by hand to see why it stops',
});

interface ProbeExec {
  readonly exec: () => Promise<{ readonly ok: boolean; readonly error: string }>;
}

export type BwrapProbe = { readonly ok: true } | ({ readonly ok: false } & BwrapFailure);

// Starts the smallest real sandbox. A sandwright run never falls back to none when this fails.
export const probeBwrap = async ({ exec }: ProbeExec): Promise<BwrapProbe> => {
  const result = await exec();
  return result.ok ? { ok: true } : { ok: false, ...describeBwrapFailure(result.error) };
};
