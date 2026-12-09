import { randomBytes } from 'node:crypto';
import {
  DEVICE_NAME_MAX_LENGTH,
  LAST_SEEN_STEP_MS,
  SESSION_COOKIE,
  SESSION_TTL_MS,
} from './constants.ts';
import { hashSecret, secretsMatch } from './hash-secret.ts';
import type { Device } from './types.ts';

export const deviceName = (name: string) =>
  name.trim().slice(0, DEVICE_NAME_MAX_LENGTH).trim() || 'Device';

export const newDevice = ({ name, now, login }: { name: string; now: number; login?: string }) => {
  const token = randomBytes(32).toString('base64url');
  const at = new Date(now).toISOString();
  const device: Device = {
    id: randomBytes(4).toString('hex'),
    name: deviceName(name),
    tokenHash: hashSecret(token),
    pairedAt: at,
    lastSeenAt: at,
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
    ...(login === undefined ? {} : { via: 'remote' as const, login }),
  };
  return { device, token };
};

// A tunnel serves HTTPS, so its cookie never travels in clear.
export const sessionCookie = (token: string, { secure = false }: { secure?: boolean } = {}) =>
  `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${secure ? '; Secure' : ''}`;

export const sessionToken = (header: string | undefined) =>
  (header ?? '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1) ?? '';

export const liveDevices = ({ devices, now }: { devices: readonly Device[]; now: number }) =>
  devices.filter(({ expiresAt }) => Date.parse(expiresAt) > now);

export const findSession = ({
  devices,
  token,
  now,
}: {
  devices: readonly Device[];
  token: string;
  now: number;
}) =>
  liveDevices({ devices, now }).find(({ tokenHash }) =>
    secretsMatch({ given: token, hash: tokenHash }),
  ) ?? null;

// The devices with this one seen now, or null when its last visit is recent enough.
export const touchDevice = ({
  devices,
  id,
  now,
}: {
  devices: readonly Device[];
  id: string;
  now: number;
}) => {
  const device = devices.find((each) => each.id === id);
  if (device === undefined || now - Date.parse(device.lastSeenAt) < LAST_SEEN_STEP_MS) {
    return null;
  }
  const lastSeenAt = new Date(now).toISOString();
  return devices.map((each) => (each.id === id ? { ...each, lastSeenAt } : each));
};

export const findDevice = ({
  devices,
  ref,
}: {
  devices: readonly Device[];
  ref: string;
}): { readonly device: Device } | { readonly error: string } => {
  const byId = devices.find(({ id }) => id === ref);
  if (byId !== undefined) {
    return { device: byId };
  }
  const named = devices.filter(({ name }) => name.toLowerCase() === ref.trim().toLowerCase());
  const [first] = named;
  if (first === undefined) {
    return { error: `No paired device ${ref}.` };
  }
  if (named.length > 1) {
    const ids = named.map(({ id }) => id);
    return {
      error: `More than one device is named ${ref}: use its id, ${ids.slice(0, -1).join(', ')} or ${ids.at(-1) ?? ''}.`,
    };
  }
  return { device: first };
};
