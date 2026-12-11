import { ALLOWED_HOSTNAMES } from './constants.ts';

export interface HostStats {
  // The one-minute load average. Memory is left out: macOS counts its file cache as used.
  readonly load: number;
  readonly cores: number;
}

export interface ServerReach {
  readonly mode: 'local' | 'lan' | 'remote';
  readonly urls: readonly string[];
}

const isLocalName = (name: string) => ALLOWED_HOSTNAMES.some((local) => local === name);

const reachOf = ({
  port,
  lan,
  remote,
}: {
  readonly port: number;
  readonly lan?: { readonly hostnames: readonly string[] } | null;
  readonly remote?: { readonly config: { readonly hostname: string } } | null;
}): ServerReach => {
  if (remote !== undefined && remote !== null) {
    return { mode: 'remote', urls: [`https://${remote.config.hostname}/`] };
  }
  if (lan !== undefined && lan !== null) {
    const names = lan.hostnames.filter((name) => !isLocalName(name));
    return { mode: 'lan', urls: names.map((name) => `http://${name}:${port}/`) };
  }
  return { mode: 'local', urls: [`http://localhost:${port}/`] };
};

export const health = async ({
  version,
  installedVersion,
  startedAt,
  port,
  lan,
  remote,
  hostStats,
  build,
}: {
  readonly version: string;
  // The page build on disk, read on each check: a rebuild changes it.
  readonly build?: () => Promise<string>;
  readonly installedVersion?: () => Promise<string>;
  readonly startedAt?: number;
  readonly port?: number;
  readonly lan?: { readonly hostnames: readonly string[] } | null;
  readonly remote?: { readonly config: { readonly hostname: string } } | null;
  readonly hostStats?: () => HostStats;
}) => {
  const installed = installedVersion === undefined ? version : await installedVersion();
  const known = startedAt !== undefined && port !== undefined && hostStats !== undefined;
  return {
    ok: true,
    version,
    installed,
    outdated: installed !== version,
    ...(build === undefined ? {} : { build: await build() }),
    ...(known
      ? {
          server: {
            startedAt: new Date(startedAt).toISOString(),
            reach: reachOf({ port, lan, remote }),
            ...hostStats(),
          },
        }
      : {}),
  };
};
