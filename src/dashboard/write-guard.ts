import { tokensMatch } from './auth.ts';
import { ALLOWED_HOSTNAMES, CSRF_HEADER } from './constants.ts';

export interface WriteRefusal {
  readonly status: number;
  readonly error: string;
}

const FORBIDDEN: WriteRefusal = { status: 403, error: 'Forbidden' };

const header = (value: string | readonly string[] | undefined) =>
  typeof value === 'string' ? value : '';

const isJson = (contentType: string) =>
  contentType.split(';')[0]?.trim().toLowerCase() === 'application/json';

// Why a write may not go on, or null. LAN mode never writes: its token travels in plain HTTP.
export const guardWrite = ({
  headers,
  port,
  csrfToken,
  lan,
}: {
  headers: Readonly<Record<string, string | readonly string[] | undefined>>;
  port: number;
  csrfToken: string;
  lan: boolean;
}): WriteRefusal | null => {
  if (lan) {
    return FORBIDDEN;
  }
  const origin = header(headers.origin);
  if (!ALLOWED_HOSTNAMES.some((name) => origin === `http://${name}:${port}`)) {
    return FORBIDDEN;
  }
  if (!tokensMatch({ given: header(headers[CSRF_HEADER]), expected: csrfToken })) {
    return FORBIDDEN;
  }
  if (!isJson(header(headers['content-type']))) {
    return { status: 415, error: 'Unsupported media type' };
  }
  return null;
};
