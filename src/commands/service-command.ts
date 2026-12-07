import { join } from 'node:path';
import { SANDWRIGHT_BIN } from '#/actions';
import { createExec } from '#/exec';
import { installService, parseServiceArgs, uninstallService } from '#/service';
import { MACHINE_PATHS } from './constants.ts';

export const serviceCommand = async (argv: string[]) => {
  const { action } = parseServiceArgs(argv);
  const input = {
    platform: process.platform,
    home: MACHINE_PATHS.home,
    uid: process.getuid?.() ?? null,
    launch: {
      node: process.execPath,
      bin: SANDWRIGHT_BIN,
      path: process.env.PATH ?? '/usr/bin:/bin',
      logPath: join(MACHINE_PATHS.logsDir, 'service.log'),
    },
  };
  const tools = {
    launchctl: createExec({ bin: 'launchctl', cwd: '/' }),
    systemctl: createExec({ bin: 'systemctl', cwd: '/' }),
  };
  console.log(
    await (action === 'install' ? installService(input, tools) : uninstallService(input, tools)),
  );
  return 0;
};
