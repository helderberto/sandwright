import type { IncomingHttpHeaders } from 'node:http';
import { deviceCsrf, type Device } from '#/devices';
import { tokensMatch } from './auth.ts';
import { CSRF_HEADER } from './constants.ts';
import { guardWrite, type WriteRefusal } from './write-guard.ts';

const FORBIDDEN: WriteRefusal = { status: 403, error: 'Forbidden' };

const header = (value: string | readonly string[] | undefined) =>
  typeof value === 'string' ? value : '';

const isJson = (contentType: string) =>
  contentType.split(';')[0]?.trim().toLowerCase() === 'application/json';

// Subscribing a phone to push is the one write a device behind a tunnel may make: a push service
// needs HTTPS, so a phone off the Wi-Fi can't subscribe any other way. It changes nothing but where
// this device's own report goes. A tunnel's request already passed the gate's origin check.
export const guardPush = ({
  headers,
  port,
  csrfToken,
  device,
}: {
  headers: IncomingHttpHeaders;
  port: number;
  csrfToken: string;
  // The paired device asking, or null for this machine.
  device: Device | null;
}): WriteRefusal | null => {
  if (device === null) {
    return guardWrite({ headers, port, csrfToken, lan: false });
  }
  const host = header(headers.host);
  const origin = header(headers.origin);
  if (host === '') {
    return FORBIDDEN;
  }
  if (device.via === 'remote' ? origin !== `https://${host}` : origin !== `http://${host}`) {
    return FORBIDDEN;
  }
  if (
    device.via !== 'remote' &&
    !tokensMatch({
      given: header(headers[CSRF_HEADER]),
      expected: deviceCsrf({ secret: csrfToken, deviceId: device.id }),
    })
  ) {
    return FORBIDDEN;
  }
  return isJson(header(headers['content-type']))
    ? null
    : { status: 415, error: 'Unsupported media type' };
};
