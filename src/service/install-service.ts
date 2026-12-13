import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Exec } from '#/exec';
import { LAUNCHD_LABEL, SYSTEMD_UNIT } from './constants.ts';
import { launchdPlist, servicePath, systemdUnit } from './service-files.ts';
import type { ServiceLaunch } from './types.ts';

interface ServiceInput {
  readonly platform: NodeJS.Platform;
  readonly home: string;
  readonly uid: number | null;
  readonly user: string;
  readonly headless: boolean;
  readonly launch: ServiceLaunch;
}

interface ServiceTools {
  readonly launchctl: Exec;
  readonly systemctl: Exec;
  readonly loginctl: Exec;
}

const pathFor = ({ platform, home }: ServiceInput) => {
  const path = servicePath({ platform, home });
  if (path === null) {
    throw new Error('sandwright service needs macOS (launchd) or Linux (systemd).');
  }
  return path;
};

const ignore = () => '';

// Lingering keeps the user's systemd service running with nobody logged in.
const lingerNote = async ({ user }: ServiceInput, { loginctl }: ServiceTools) =>
  loginctl(['enable-linger', user]).then(
    () => ' Lingering is on: it keeps running with nobody logged in.',
    () =>
      ` Lingering needs sudo, so it keeps running only while you are logged in. Run: sudo loginctl enable-linger ${user}`,
  );

// A loaded service keeps the copy it started with until it restarts, so a reinstall says how.
const runningNote = async (
  { input, path }: { input: ServiceInput; path: string },
  tools: ServiceTools,
) => {
  if (input.platform === 'darwin') {
    const domain = `gui/${input.uid ?? ''}`;
    return tools
      .launchctl(['print', `${domain}/${LAUNCHD_LABEL}`])
      .then(
        () =>
          ` launchd still runs the copy it loaded before. To switch now, while no run is going: launchctl bootout ${domain} ${path} && launchctl bootstrap ${domain} ${path}`,
        ignore,
      );
  }
  return tools
    .systemctl(['--user', 'is-active', SYSTEMD_UNIT])
    .then(
      () =>
        ` The running service keeps its old command. To switch now, while no run is going: systemctl --user restart ${SYSTEMD_UNIT}`,
      ignore,
    );
};

// launchd loads the agents in LaunchAgents at login, so nothing runs before then.
export const installService = async (input: ServiceInput, tools: ServiceTools) => {
  const path = pathFor(input);
  await mkdir(dirname(path), { recursive: true });
  await mkdir(dirname(input.launch.logPath), { recursive: true });
  const darwin = input.platform === 'darwin';
  await writeFile(path, darwin ? launchdPlist(input.launch) : systemdUnit(input.launch));
  if (!darwin) {
    await tools.systemctl(['--user', 'daemon-reload']);
    await tools.systemctl(['--user', 'enable', SYSTEMD_UNIT]);
  }
  const lingering =
    input.platform === 'linux' && input.headless ? await lingerNote(input, tools) : '';
  const running = await runningNote({ input, path }, tools);
  return `Installed ${path}. At each login: sandwright resume --yes, then the dashboard${input.launch.lan ? ', open to the LAN' : ''}${input.launch.watch ? ' and sandwright watch' : ''}. Its output: ${input.launch.logPath}${lingering}${running}`;
};

// Unloading fails when the service isn't running: that's fine, the file goes anyway.
export const uninstallService = async (input: ServiceInput, tools: ServiceTools) => {
  const path = pathFor(input);
  if (!existsSync(path)) {
    return 'No sandwright service is installed.';
  }
  if (input.platform === 'darwin') {
    await tools.launchctl(['bootout', `gui/${input.uid ?? ''}`, path]).catch(ignore);
  } else {
    await tools.systemctl(['--user', 'disable', '--now', SYSTEMD_UNIT]).catch(ignore);
  }
  await rm(path, { force: true });
  if (input.platform !== 'darwin') {
    await tools.systemctl(['--user', 'daemon-reload']).catch(ignore);
  }
  return `Removed ${path}.`;
};
