import { delimiter } from 'node:path';
import { FIXED_PATH } from './constants.ts';
import { BRIDGE_PORT } from './proxy/index.ts';

const PROXY_URL = `http://127.0.0.1:${BRIDGE_PORT}`;

// Points every common client at the bridge. NODE_USE_ENV_PROXY makes Node's own fetch honor them.
const PROXY_ENV: Readonly<Record<string, string>> = {
  HTTP_PROXY: PROXY_URL,
  HTTPS_PROXY: PROXY_URL,
  ALL_PROXY: PROXY_URL,
  http_proxy: PROXY_URL,
  https_proxy: PROXY_URL,
  all_proxy: PROXY_URL,
  NO_PROXY: '',
  no_proxy: '',
  NODE_USE_ENV_PROXY: '1',
};

// The host env never enters: only the spec's own vars, a platform's quirks, three fixed ones, and the proxy's when locked.
export const sandboxEnv = ({
  env,
  box,
  pathDirs,
  locked = false,
  platform = {},
}: {
  env: Readonly<Record<string, string>>;
  box: { readonly home: string; readonly tmp: string; readonly bin: string };
  pathDirs: readonly string[];
  locked?: boolean;
  platform?: Readonly<Record<string, string>>;
}): Readonly<Record<string, string>> => ({
  ...platform,
  ...env,
  ...(locked ? PROXY_ENV : {}),
  HOME: box.home,
  TMPDIR: box.tmp,
  PATH: [box.bin, ...pathDirs, ...FIXED_PATH].join(delimiter),
});
