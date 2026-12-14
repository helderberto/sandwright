import { listDevices } from '#/devices';
import { pushToDevices, type PushMessage } from '#/push';
import type { Report } from '#/report';
import { MACHINE_PATHS } from './constants.ts';
import { PUSH_FILES } from './report-files.ts';

// Counts only: the push service carries it, so it names no run, branch or title.
export const pushMessage = (report: Report): PushMessage => ({
  title: 'Morning report',
  body: [
    report.needsYou.length === 0 ? 'Nothing needs you' : `${report.needsYou.length} need you`,
    `${report.merged.length} merged`,
    ...(report.reverted.length === 0 ? [] : [`${report.reverted.length} reverted`]),
  ].join(', '),
  url: '/',
});

// Tapping the push opens Needs you, with its Since yesterday strip. Only devices still paired get it.
export const reportToPhones = async (report: Report) => {
  const active = new Set(
    listDevices({
      files: { devicesFile: MACHINE_PATHS.devicesFile, pairingFile: MACHINE_PATHS.pairingFile },
      now: Date.now(),
    }).map(({ id }) => id),
  );
  await pushToDevices({
    files: PUSH_FILES,
    message: pushMessage(report),
    isActive: (deviceId) => deviceId === 'local' || active.has(deviceId),
  });
};
