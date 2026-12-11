import { CSRF_HEADER } from './post-action';

export type PairResult = 'paired' | 'wrong' | 'closed' | 'offline';

export interface PairedDevice {
  readonly id: string;
  readonly name: string;
  readonly pairedAt: string;
  readonly lastSeenAt: string;
}

export interface DevicesPayload {
  readonly lan: boolean;
  readonly devices: readonly PairedDevice[];
}

export interface PairingWindow {
  readonly code: string;
  readonly links: readonly string[];
  readonly qr: string | null;
  readonly expiresAt: string;
}

const JSON_HEADERS = { 'content-type': 'application/json' };

const PAIR_RESULTS: Readonly<Record<number, PairResult>> = {
  200: 'paired',
  401: 'wrong',
  410: 'closed',
};

export const pairThisDevice = async (body: {
  readonly code: string;
  readonly name: string;
}): Promise<PairResult> => {
  const response = await fetch('/api/pair', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  }).catch(() => null);
  return response === null ? 'offline' : (PAIR_RESULTS[response.status] ?? 'offline');
};

export const fetchDevices = async (signal: AbortSignal): Promise<DevicesPayload> => {
  const response = await fetch('/api/devices', { signal, headers: { accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`GET /api/devices: ${response.status}`);
  }
  return (await response.json()) as DevicesPayload;
};

const post = (url: string, token: string) =>
  fetch(url, { method: 'POST', headers: { ...JSON_HEADERS, [CSRF_HEADER]: token }, body: '{}' });

const errorOf = (body: unknown) =>
  typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
    ? body.error
    : 'The dashboard didn’t answer.';

export const openPairing = async (
  token: string,
): Promise<PairingWindow | { readonly error: string }> => {
  const response = await post('/api/pairing', token).catch(() => null);
  const body: unknown = await response?.json().catch(() => null);
  return response?.ok === true ? (body as PairingWindow) : { error: errorOf(body) };
};

export const revokeDevice = async ({
  id,
  token,
}: {
  readonly id: string;
  readonly token: string;
}): Promise<boolean> => {
  const response = await post(`/api/devices/${encodeURIComponent(id)}/revoke`, token).catch(
    () => null,
  );
  return response?.ok === true;
};

const NAMES: readonly (readonly [RegExp, string])[] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android phone'],
  [/Macintosh/, 'Mac'],
  [/Windows/, 'Windows PC'],
];

export const defaultDeviceName = (userAgent: string): string =>
  NAMES.find(([pattern]) => pattern.test(userAgent))?.[1] ?? 'This device';

export const typedCode = (input: string): string => {
  const digits = input.replace(/\D/g, '').slice(0, 6);
  return digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits;
};

export const pairCodeFromUrl = (search: string): string => {
  const digits = new URLSearchParams(search).get('pair')?.replace(/\D/g, '') ?? '';
  return digits.length === 6 ? typedCode(digits) : '';
};
