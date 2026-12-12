import { join } from 'node:path';
import { LAUNCHD_LABEL, SYSTEMD_UNIT } from './constants.ts';
import type { ServiceLaunch } from './types.ts';

export const servicePath = ({ platform, home }: { platform: NodeJS.Platform; home: string }) => {
  if (platform === 'darwin') {
    return join(home, 'Library', 'LaunchAgents', `${LAUNCHD_LABEL}.plist`);
  }
  if (platform === 'linux') {
    return join(home, '.config', 'systemd', 'user', SYSTEMD_UNIT);
  }
  return null;
};

const dashboard = (port: number | undefined) =>
  port === undefined ? 'dashboard' : `dashboard --port ${port}`;

const shellQuote = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

const xml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// launchd runs one program: a shell runs resume, starts the watch, then becomes the dashboard.
// A subshell starts the watch, so launchd reaps it, not the dashboard. It shares the job, so launchd stops it with the dashboard.
export const launchdPlist = ({ node, bin, path, logPath, watch, port }: ServiceLaunch) => {
  const sandwright = `${shellQuote(node)} ${shellQuote(bin)}`;
  const watching = watch ? `(${sandwright} watch &); ` : '';
  const script = `${sandwright} resume --yes; ${watching}exec ${sandwright} ${dashboard(port)}`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LAUNCHD_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/sh</string>
    <string>-c</string>
    <string>${xml(script)}</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>${xml(path)}</string>
  </dict>
  <key>RunAtLoad</key>
  <true/>
  <key>StandardOutPath</key>
  <string>${xml(logPath)}</string>
  <key>StandardErrorPath</key>
  <string>${xml(logPath)}</string>
</dict>
</plist>
`;
};

// The leading - on ExecStartPre: a resume that fails still lets the dashboard start.
// With projects, a shell starts the watch in a subshell, so init reaps it, then becomes the dashboard: the unit stops both.
export const systemdUnit = ({ node, bin, path, watch, port }: ServiceLaunch) => {
  const sandwright = `"${node}" "${bin}"`;
  const start = watch
    ? `/bin/sh -c ${shellQuote(`(${sandwright} watch &); exec ${sandwright} ${dashboard(port)}`)}`
    : `${sandwright} ${dashboard(port)}`;
  return `[Unit]
Description=sandwright: resume batches a restart cut short, then serve the dashboard

[Service]
Environment="PATH=${path}"
ExecStartPre=-${sandwright} resume --yes
ExecStart=${start}
Restart=on-failure

[Install]
WantedBy=default.target
`;
};
