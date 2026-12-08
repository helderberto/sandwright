import { DEVICE_ACTIONS, deviceCsrf, type Device, type DeviceActionName } from '#/devices';
import { tokensMatch } from './auth.ts';
import { CSRF_HEADER } from './constants.ts';
import type { WriteAction } from './route.ts';
import type { WriteRefusal } from './write-guard.ts';

const FORBIDDEN: WriteRefusal = { status: 403, error: 'Forbidden' };

const header = (value: string | readonly string[] | undefined) =>
  typeof value === 'string' ? value : '';

const isJson = (contentType: string) =>
  contentType.split(';')[0]?.trim().toLowerCase() === 'application/json';

export const isDeviceAction = (action: WriteAction): action is DeviceActionName =>
  DEVICE_ACTIONS.some((each) => each === action);

// A paired device on the LAN may run a fixed set of actions, from its own page (ADR 0017).
export const guardDeviceWrite = ({
  headers,
  csrfToken,
  device,
  action,
}: {
  headers: Readonly<Record<string, string | readonly string[] | undefined>>;
  csrfToken: string;
  device: Device;
  action: WriteAction;
}): WriteRefusal | null => {
  if (device.via === 'remote' || !isDeviceAction(action)) {
    return FORBIDDEN;
  }
  // The server checked Host against its own names already: the page came from that name.
  const host = header(headers.host);
  if (host === '' || header(headers.origin) !== `http://${host}`) {
    return FORBIDDEN;
  }
  const expected = deviceCsrf({ secret: csrfToken, deviceId: device.id });
  if (!tokensMatch({ given: header(headers[CSRF_HEADER]), expected })) {
    return FORBIDDEN;
  }
  if (!isJson(header(headers['content-type']))) {
    return { status: 415, error: 'Unsupported media type' };
  }
  return null;
};

// The write token a device's page carries: its own on the LAN, none for remote access or no session.
export const pageCsrf = ({ device, csrfToken }: { device: Device | null; csrfToken: string }) =>
  device === null || device.via === 'remote'
    ? null
    : deviceCsrf({ secret: csrfToken, deviceId: device.id });
