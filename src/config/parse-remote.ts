import type { RemoteConfig } from '#/shared';
import { MACHINE_FILE } from './constants.ts';
import { asRecord, parseString, rejectUnknownKeys } from './parse-fields.ts';

const TEAM = /^[a-z0-9][a-z0-9-]*$/;
const HOSTNAME = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
const IDENTITY = /^[^\s@*]+@[^\s@*]+$/;

const COMMON_KEYS = ['provider', 'hostname', 'allow'] as const;
const CLOUDFLARE_KEYS = [...COMMON_KEYS, 'team', 'audience'] as const;

const refuse = (problem: string) => new Error(`${MACHINE_FILE}: remote.${problem}`);

const parseAllow = (value: unknown) => {
  if (!Array.isArray(value) || value.length === 0) {
    throw refuse('allow must list at least one identity');
  }
  return value.map((entry) => {
    if (typeof entry !== 'string' || !IDENTITY.test(entry.trim())) {
      throw refuse('allow takes full identities such as you@example.com, no wildcards');
    }
    return entry.trim().toLowerCase();
  });
};

const parseHostname = (value: unknown) => {
  const hostname = parseString({ file: MACHINE_FILE, path: 'remote.hostname', value })
    .trim()
    .toLowerCase();
  if (!HOSTNAME.test(hostname)) {
    throw refuse('hostname must be a public name such as agents.example.com, with no port');
  }
  return hostname;
};

// The machine file only: a project can't open the dashboard to the internet.
export const parseRemote = (value: unknown): RemoteConfig => {
  const raw = asRecord({ file: MACHINE_FILE, path: 'remote', value });
  const { provider } = raw;
  if (provider === 'tailscale-serve') {
    rejectUnknownKeys({ file: MACHINE_FILE, raw, allowed: COMMON_KEYS });
    return { provider, hostname: parseHostname(raw.hostname), allow: parseAllow(raw.allow) };
  }
  if (provider !== 'cloudflare-access') {
    throw refuse('provider must be cloudflare-access or tailscale-serve');
  }
  rejectUnknownKeys({ file: MACHINE_FILE, raw, allowed: CLOUDFLARE_KEYS });
  const team = parseString({ file: MACHINE_FILE, path: 'remote.team', value: raw.team }).trim();
  if (!TEAM.test(team)) {
    throw refuse('team must be your Cloudflare team name, such as my-team');
  }
  return {
    provider,
    hostname: parseHostname(raw.hostname),
    team,
    audience: parseString({ file: MACHINE_FILE, path: 'remote.audience', value: raw.audience }),
    allow: parseAllow(raw.allow),
  };
};
