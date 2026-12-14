import { listDevices } from '#/devices';
import { pushToDevices, type PushMessage } from '#/push';
import { MACHINE_PATHS } from './constants.ts';
import { PUSH_FILES } from './report-files.ts';

// Only devices still paired get it.
export const pushToPhones = async (message: PushMessage) => {
  const active = new Set(
    listDevices({
      files: { devicesFile: MACHINE_PATHS.devicesFile, pairingFile: MACHINE_PATHS.pairingFile },
      now: Date.now(),
    }).map(({ id }) => id),
  );
  await pushToDevices({
    files: PUSH_FILES,
    message,
    isActive: (deviceId) => deviceId === 'local' || active.has(deviceId),
  });
};
