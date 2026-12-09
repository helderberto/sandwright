import { styleText } from 'node:util';
import type { MachineConfig } from '#/config';
import { keepAwakeFor } from '#/keep-awake';
import { isHeadless } from '#/shared';

// What keeps the machine awake while a batch runs.
export const awakeFor = ({
  keepAwake,
  machine,
}: {
  keepAwake: Parameters<typeof keepAwakeFor>[0]['cli'];
  machine: MachineConfig;
}) => ({
  enabled: keepAwakeFor({ cli: keepAwake, machine: machine.keepAwake }),
  platform: process.platform,
  headless: isHeadless({ platform: process.platform, env: process.env }),
  pid: process.pid,
  log: console.log,
  warn: (message: string) => console.log(styleText('dim', message)),
});
