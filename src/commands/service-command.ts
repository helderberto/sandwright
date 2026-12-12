import { userInfo } from 'node:os';
import { join } from 'node:path';
import { SANDWRIGHT_BIN } from '#/actions';
import { loadMachineConfig } from '#/config';
import { createExec } from '#/exec';
import { installService, parseServiceArgs, uninstallService } from '#/service';
import { isHeadless } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';
import { buildLocalNotifier, notifierNote } from './notifier-note.ts';

export const serviceCommand = async (argv: string[]) => {
  const { action } = parseServiceArgs(argv);
  const config = await loadMachineConfig(MACHINE_PATHS.configFile).catch(() => null);
  const input = {
    platform: process.platform,
    home: MACHINE_PATHS.home,
    uid: process.getuid?.() ?? null,
    user: userInfo().username,
    headless: isHeadless({ platform: process.platform, env: process.env }),
    launch: {
      node: process.execPath,
      bin: SANDWRIGHT_BIN,
      path: process.env.PATH ?? '/usr/bin:/bin',
      logPath: join(MACHINE_PATHS.logsDir, 'service.log'),
      watch: (config?.projects ?? []).length > 0,
    },
  };
  const tools = {
    launchctl: createExec({ bin: 'launchctl', cwd: '/' }),
    systemctl: createExec({ bin: 'systemctl', cwd: '/' }),
    loginctl: createExec({ bin: 'loginctl', cwd: '/' }),
  };
  console.log(
    await (action === 'install' ? installService(input, tools) : uninstallService(input, tools)),
  );
  const note =
    action === 'install'
      ? await notifierNote({ platform: process.platform, build: buildLocalNotifier })
      : null;
  if (note !== null) {
    console.log(note);
  }
  return 0;
};
