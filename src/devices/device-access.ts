import {
  clearPairing,
  readDevices,
  readPairing,
  writeDevices,
  writePairing,
} from './device-store.ts';
import {
  findDevice,
  findSession,
  liveDevices,
  newDevice,
  sessionToken,
  touchDevice,
} from './device-sessions.ts';
import { newCode, openWindow, tryCode } from './pairing-window.ts';
import type { DeviceFiles, PairOutcome } from './types.ts';

// Opens a new window, closing any other, and returns its code: the only place it exists in clear.
export const openPairing = ({ files, now }: { files: DeviceFiles; now: number }) => {
  const code = newCode();
  writePairing({ path: files.pairingFile, window: openWindow({ code, now }) });
  return code;
};

export const closePairing = (files: DeviceFiles) => clearPairing(files.pairingFile);

export const pairDevice = ({
  files,
  code,
  name,
  now,
  login,
}: {
  files: DeviceFiles;
  code: string;
  name: string;
  now: number;
  // Set for a pairing that came through a tunnel: the session belongs to this identity.
  login?: string;
}): { readonly outcome: PairOutcome; readonly token: string | null } => {
  const tried = tryCode({ window: readPairing(files.pairingFile), code, now });
  if (tried.window === null) {
    clearPairing(files.pairingFile);
  } else {
    writePairing({ path: files.pairingFile, window: tried.window });
  }
  if (tried.outcome !== 'paired') {
    return { outcome: tried.outcome, token: null };
  }
  const { device, token } = newDevice({ name, now, login });
  const devices = liveDevices({ devices: readDevices(files.devicesFile), now });
  writeDevices({ path: files.devicesFile, devices: [...devices, device] });
  return { outcome: 'paired', token };
};

export const listDevices = ({ files, now }: { files: DeviceFiles; now: number }) => {
  const stored = readDevices(files.devicesFile);
  const devices = liveDevices({ devices: stored, now });
  if (devices.length !== stored.length) {
    writeDevices({ path: files.devicesFile, devices });
  }
  return devices;
};

// The device a request's cookie belongs to, or null. Read each time, so a revoke takes effect at once.
export const checkSession = ({
  files,
  cookie,
  now,
}: {
  files: DeviceFiles;
  cookie: string | undefined;
  now: number;
}) => {
  const token = sessionToken(cookie);
  if (token === '') {
    return null;
  }
  const devices = readDevices(files.devicesFile);
  const device = findSession({ devices, token, now });
  if (device === null) {
    return null;
  }
  const touched = touchDevice({ devices: liveDevices({ devices, now }), id: device.id, now });
  if (touched !== null) {
    writeDevices({ path: files.devicesFile, devices: touched });
  }
  return device;
};

export const revokeDevice = ({ files, ref }: { files: DeviceFiles; ref: string }) => {
  const devices = readDevices(files.devicesFile);
  const found = findDevice({ devices, ref });
  if ('device' in found) {
    writeDevices({
      path: files.devicesFile,
      devices: devices.filter(({ id }) => id !== found.device.id),
    });
  }
  return found;
};
