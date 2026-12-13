import { launchdPlist, servicePath, systemdUnit } from './service-files.ts';

const launch = {
  node: '/opt/node/bin/node',
  bin: "/Users/me/it's/sandwright/bin/sandwright.js",
  path: '/opt/node/bin:/usr/bin:/bin',
  logPath: '/Users/me/.local/state/sandwright/logs/service.log',
  watch: false,
  lan: false,
};

const SANDWRIGHT = `'/opt/node/bin/node' '/Users/me/it'\\''s/sandwright/bin/sandwright.js'`;

describe('servicePath', () => {
  it.each([
    ['darwin', '/Users/me/Library/LaunchAgents/dev.sandwright.agent.plist'],
    ['linux', '/Users/me/.config/systemd/user/sandwright.service'],
    ['win32', null],
  ] as const)('on %s is %s', (platform, path) => {
    expect(servicePath({ platform, home: '/Users/me' })).toBe(path);
  });
});

describe('launchdPlist', () => {
  const plist = launchdPlist(launch);

  it('runs at login: resume --yes, then the dashboard', () => {
    expect(plist).toContain('<key>Label</key>\n  <string>dev.sandwright.agent</string>');
    expect(plist).toContain('<key>RunAtLoad</key>\n  <true/>');
    expect(plist).toContain(
      `<string>'/opt/node/bin/node' '/Users/me/it'\\''s/sandwright/bin/sandwright.js' resume --yes; exec '/opt/node/bin/node' '/Users/me/it'\\''s/sandwright/bin/sandwright.js' dashboard</string>`,
    );
  });

  it('keeps the PATH sandwright had, and logs to the service log', () => {
    expect(plist).toContain('<key>PATH</key>\n    <string>/opt/node/bin:/usr/bin:/bin</string>');
    expect(plist).toContain(
      '<key>StandardOutPath</key>\n  <string>/Users/me/.local/state/sandwright/logs/service.log</string>',
    );
  });

  it('starts sandwright watch beside the dashboard when projects are set', () => {
    expect(launchdPlist({ ...launch, watch: true })).toContain(
      `<string>${SANDWRIGHT} resume --yes; (${SANDWRIGHT} watch &amp;); exec ${SANDWRIGHT} dashboard</string>`,
    );
  });

  it('starts no watch when no projects are set', () => {
    expect(plist).not.toContain(' watch');
  });

  it('opens the dashboard to the LAN with --lan', () => {
    expect(launchdPlist({ ...launch, lan: true })).toContain(
      `exec ${SANDWRIGHT} dashboard --lan</string>`,
    );
  });

  it('escapes what XML would read as markup', () => {
    expect(launchdPlist({ ...launch, path: '/a&b' })).toContain('<string>/a&amp;b</string>');
  });
});

describe('systemdUnit', () => {
  const unit = systemdUnit(launch);

  it('resumes first, never failing the unit, then serves the dashboard', () => {
    expect(unit).toContain(
      `ExecStartPre=-"/opt/node/bin/node" "/Users/me/it's/sandwright/bin/sandwright.js" resume --yes`,
    );
    expect(unit).toContain(
      `ExecStart="/opt/node/bin/node" "/Users/me/it's/sandwright/bin/sandwright.js" dashboard`,
    );
  });

  it('starts sandwright watch beside the dashboard when projects are set', () => {
    expect(systemdUnit({ ...launch, watch: true })).toContain(
      `ExecStart=/bin/sh -c '("/opt/node/bin/node" "/Users/me/it'\\''s/sandwright/bin/sandwright.js" watch &); exec "/opt/node/bin/node" "/Users/me/it'\\''s/sandwright/bin/sandwright.js" dashboard'`,
    );
  });

  it('starts no watch when no projects are set', () => {
    expect(unit).not.toContain(' watch');
  });

  it('opens the dashboard to the LAN with --lan, watch or not', () => {
    expect(systemdUnit({ ...launch, lan: true })).toContain(
      `ExecStart="/opt/node/bin/node" "/Users/me/it's/sandwright/bin/sandwright.js" dashboard --lan\n`,
    );
    expect(systemdUnit({ ...launch, lan: true, watch: true })).toContain(
      `exec "/opt/node/bin/node" "/Users/me/it'\\''s/sandwright/bin/sandwright.js" dashboard --lan'`,
    );
  });

  it('starts at login with the PATH sandwright had', () => {
    expect(unit).toContain('Environment="PATH=/opt/node/bin:/usr/bin:/bin"');
    expect(unit).toContain('WantedBy=default.target');
  });
});
