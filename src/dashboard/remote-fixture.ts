import { mkdir, writeFile } from 'node:fs/promises';
import { request as httpRequest, type IncomingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { text } from 'node:stream/consumers';
import { openPairing } from '#/devices';
import { cloudflareIdentity } from '#/remote';
import { makeTestKey, signRs256 } from '#/test-support';
import type { RemoteAccess } from './remote-gate.ts';
import { startDashboard } from './server.ts';
import type { DashboardOptions, PushControl } from './types.ts';

export interface Reply {
  readonly status: number;
  readonly headers: IncomingHttpHeaders;
  readonly text: string;
}

export const HOST = 'agents.example.com';
export const CLOUDFLARE = {
  provider: 'cloudflare-access',
  hostname: HOST,
  team: 'my-team',
  audience: 'aud-tag',
  allow: ['you@example.com', 'other@example.com'],
} as const;

export const send = ({
  port,
  path = '/',
  method = 'GET',
  headers,
  body,
}: {
  port: number;
  path?: string;
  method?: string;
  headers: Readonly<Record<string, string>>;
  body?: unknown;
}) =>
  new Promise<Reply>((resolve, reject) => {
    const all = {
      ...headers,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    };
    const req = httpRequest({ host: '127.0.0.1', port, method, path, headers: all }, (res) => {
      text(res)
        .then((body) => resolve({ status: res.statusCode ?? 0, headers: res.headers, text: body }))
        .catch(reject);
    });
    req.on('error', reject);
    req.end(body === undefined ? undefined : JSON.stringify(body));
  });

export const setup = async ({
  tempDir,
  remote,
  lan = false,
  push,
  accessLog,
}: {
  tempDir: string;
  remote: Omit<RemoteAccess, 'devices'> | null;
  lan?: boolean;
  push?: PushControl;
  accessLog?: DashboardOptions['accessLog'];
}) => {
  const files = {
    devicesFile: join(tempDir, 'state', 'devices.json'),
    pairingFile: join(tempDir, 'state', 'pairing.json'),
  };
  const distDir = join(tempDir, 'dist');
  await mkdir(distDir, { recursive: true });
  await writeFile(join(distDir, 'index.html'), '<html><head></head></html>');
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir,
    remote: remote === null ? null : { ...remote, devices: files },
    ...(push === undefined ? {} : { push }),
    ...(accessLog === undefined ? {} : { accessLog }),
    lan: lan ? { hostnames: ['localhost', '127.0.0.1', 'my-mac.local'], devices: files } : null,
  });
  onTestFinished(() => dashboard.close());
  return { files, port: dashboard.port };
};

export const cloudflare = async (
  tempDir: string,
  extra: {
    readonly accessLog?: DashboardOptions['accessLog'];
    readonly readAllow?: () => Promise<readonly string[]>;
    readonly push?: PushControl;
  } = {},
) => {
  const key = makeTestKey('k1');
  const fetcher = async () => Response.json({ keys: [key.jwk] });
  const check = cloudflareIdentity({ remote: CLOUDFLARE, fetcher });
  const { accessLog, readAllow, push } = extra;
  const base = await setup({
    tempDir,
    accessLog,
    push,
    remote: {
      config: CLOUDFLARE,
      provider: 'cloudflare-access',
      check,
      ...(readAllow === undefined ? {} : { readAllow }),
    },
  });
  const token = (login: string, over: Record<string, unknown> = {}) =>
    signRs256({
      key,
      payload: {
        iss: 'https://my-team.cloudflareaccess.com',
        aud: ['aud-tag'],
        exp: Date.now() / 1000 + 600,
        nbf: Date.now() / 1000 - 60,
        email: login,
        ...over,
      },
    });
  const as = (login: string) => ({ host: HOST, 'cf-access-jwt-assertion': token(login) });
  const pair = async (login: string) => {
    const code = openPairing({ files: base.files, now: Date.now() });
    const reply = await send({
      port: base.port,
      path: '/api/pair',
      method: 'POST',
      headers: { ...as(login), origin: `https://${HOST}` },
      body: { code, name: 'Laptop' },
    });
    return { reply, cookie: (reply.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '' };
  };
  return { ...base, token, as, pair };
};
