import { delimiter } from 'node:path';
import { FIXED_PATH } from './constants.ts';
import { BRIDGE_PORT } from './proxy/index.ts';

// Loopback stays off the proxy: it refuses it, and a sandbox's own loopback never leaves it.
const LOOPBACK = 'localhost,127.0.0.1,::1';

// Only the off values: a project turns Node's env-proxy off, so request-mocking libraries work.
const NODE_PROXY_OFF = ['0', ''];

// Points every common client at the bridge. NODE_USE_ENV_PROXY makes Node's own fetch honor them.
const proxyEnv = ({
  port,
  env,
}: {
  port: number;
  env: Readonly<Record<string, string>>;
}): Readonly<Record<string, string>> => {
  const url = `http://127.0.0.1:${port}`;
  const nodeProxy = env.NODE_USE_ENV_PROXY;
  return {
    HTTP_PROXY: url,
    HTTPS_PROXY: url,
    ALL_PROXY: url,
    http_proxy: url,
    https_proxy: url,
    all_proxy: url,
    NO_PROXY: LOOPBACK,
    no_proxy: LOOPBACK,
    NODE_USE_ENV_PROXY:
      nodeProxy !== undefined && NODE_PROXY_OFF.includes(nodeProxy) ? nodeProxy : '1',
  };
};

// The host env never enters: only the spec's own vars, a platform's quirks, three fixed ones, and the proxy's when locked.
export const sandboxEnv = ({
  env,
  box,
  pathDirs,
  locked = false,
  proxyPort = BRIDGE_PORT,
  platform = {},
}: {
  env: Readonly<Record<string, string>>;
  box: { readonly home: string; readonly tmp: string; readonly bin: string };
  pathDirs: readonly string[];
  locked?: boolean;
  // Where the proxy listens in the sandbox. The bridge's port unless the proxy is on the host loopback.
  proxyPort?: number;
  platform?: Readonly<Record<string, string>>;
}): Readonly<Record<string, string>> => ({
  ...platform,
  ...env,
  ...(locked ? proxyEnv({ port: proxyPort, env }) : {}),
  HOME: box.home,
  TMPDIR: box.tmp,
  PATH: [box.bin, ...pathDirs, ...FIXED_PATH].join(delimiter),
});
