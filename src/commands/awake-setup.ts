import { styleText } from 'node:util';
import { keepAwakeFor } from '#/keep-awake';
import { isHeadless } from '#/shared';

// What keeps the machine awake for a batch, from the flag and the machine config.
export const awakeSetup = ({
  cli,
  machine,
}: {
  cli: boolean | null;
  machine: boolean | undefined;
}) => ({
  enabled: keepAwakeFor({ cli, machine }),
  platform: process.platform,
  headless: isHeadless({ platform: process.platform, env: process.env }),
  pid: process.pid,
  log: console.log,
  warn: (message: string) => console.log(styleText('dim', message)),
});
