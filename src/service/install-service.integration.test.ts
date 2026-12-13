import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { installService, uninstallService } from './install-service.ts';

const launch = (home: string) => ({
  node: '/opt/node/bin/node',
  bin: '/opt/sandwright/bin/sandwright.js',
  path: '/opt/node/bin:/usr/bin',
  logPath: join(home, '.local', 'state', 'sandwright', 'logs', 'service.log'),
  watch: false,
  lan: false,
});

const tools = () => ({
  launchctl: vi.fn(async () => ''),
  systemctl: vi.fn(async () => ''),
  loginctl: vi.fn(async () => ''),
});

describe('installService', () => {
  it('writes the launchd agent on macOS, loading nothing now', async ({ tempDir }) => {
    const fakes = tools();

    const message = await installService(
      {
        platform: 'darwin',
        home: tempDir,
        uid: 501,
        user: 'me',
        headless: false,
        launch: launch(tempDir),
      },
      fakes,
    );

    const path = join(tempDir, 'Library', 'LaunchAgents', 'dev.sandwright.agent.plist');
    const plist = await readFile(path, 'utf8');
    expect(plist).toContain('<string>dev.sandwright.agent</string>');
    expect(plist).toContain("'/opt/sandwright/bin/sandwright.js' resume --yes");
    expect(message).toContain(path);
    expect(fakes.launchctl.mock.calls).toEqual([[['print', 'gui/501/dev.sandwright.agent']]]);
  });

  it('writes and enables the systemd user unit on Linux', async ({ tempDir }) => {
    const fakes = tools();

    await installService(
      {
        platform: 'linux',
        home: tempDir,
        uid: 1000,
        user: 'me',
        headless: false,
        launch: launch(tempDir),
      },
      fakes,
    );

    const unit = await readFile(
      join(tempDir, '.config', 'systemd', 'user', 'sandwright.service'),
      'utf8',
    );
    expect(unit).toContain(
      'ExecStart="/opt/node/bin/node" "/opt/sandwright/bin/sandwright.js" dashboard',
    );
    expect(fakes.systemctl.mock.calls).toEqual([
      [['--user', 'daemon-reload']],
      [['--user', 'enable', 'sandwright.service']],
      [['--user', 'is-active', 'sandwright.service']],
    ]);
  });

  it('leaves lingering alone on a desktop Linux host', async ({ tempDir }) => {
    const fakes = tools();

    await installService(
      {
        platform: 'linux',
        home: tempDir,
        uid: 1000,
        user: 'me',
        headless: false,
        launch: launch(tempDir),
      },
      fakes,
    );

    expect(fakes.loginctl).not.toHaveBeenCalled();
  });

  it('enables lingering on a headless Linux host, so the service outlives logins', async ({
    tempDir,
  }) => {
    const fakes = tools();

    const message = await installService(
      {
        platform: 'linux',
        home: tempDir,
        uid: 1000,
        user: 'me',
        headless: true,
        launch: launch(tempDir),
      },
      fakes,
    );

    expect(fakes.loginctl).toHaveBeenCalledWith(['enable-linger', 'me']);
    expect(message).toContain('Lingering is on');
  });

  it('prints the command when enabling lingering needs sudo', async ({ tempDir }) => {
    const fakes = { ...tools(), loginctl: vi.fn(async () => Promise.reject(new Error('denied'))) };

    const message = await installService(
      {
        platform: 'linux',
        home: tempDir,
        uid: 1000,
        user: 'me',
        headless: true,
        launch: launch(tempDir),
      },
      fakes,
    );

    expect(message).toContain('sudo loginctl enable-linger me');
  });

  it('never touches lingering on macOS, headless or not', async ({ tempDir }) => {
    const fakes = tools();

    await installService(
      {
        platform: 'darwin',
        home: tempDir,
        uid: 501,
        user: 'me',
        headless: true,
        launch: launch(tempDir),
      },
      fakes,
    );

    expect(fakes.loginctl).not.toHaveBeenCalled();
  });

  it('refuses a platform with neither', async ({ tempDir }) => {
    await expect(
      installService(
        {
          platform: 'win32',
          home: tempDir,
          uid: null,
          user: 'me',
          headless: false,
          launch: launch(tempDir),
        },
        tools(),
      ),
    ).rejects.toThrow('macOS (launchd) or Linux (systemd)');
  });
});

describe('uninstallService', () => {
  it('unloads and removes the launchd agent', async ({ tempDir }) => {
    const fakes = tools();
    const input = {
      platform: 'darwin' as const,
      home: tempDir,
      uid: 501,
      user: 'me',
      headless: false,
      launch: launch(tempDir),
    };
    await installService(input, fakes);

    await uninstallService(input, fakes);

    const path = join(tempDir, 'Library', 'LaunchAgents', 'dev.sandwright.agent.plist');
    expect(existsSync(path)).toBe(false);
    expect(fakes.launchctl).toHaveBeenCalledWith(['bootout', 'gui/501', path]);
  });

  it('disables and removes the systemd unit, even when it was never loaded', async ({
    tempDir,
  }) => {
    const fakes = {
      ...tools(),
      systemctl: vi.fn(async (args: readonly string[]) => {
        if (args[1] === 'disable') {
          throw new Error('not loaded');
        }
        return '';
      }),
    };
    const input = {
      platform: 'linux' as const,
      home: tempDir,
      uid: 1000,
      user: 'me',
      headless: false,
      launch: launch(tempDir),
    };
    await installService(input, fakes);

    await uninstallService(input, fakes);

    expect(existsSync(join(tempDir, '.config', 'systemd', 'user', 'sandwright.service'))).toBe(
      false,
    );
  });

  it('says so when nothing is installed', async ({ tempDir }) => {
    const input = {
      platform: 'darwin' as const,
      home: tempDir,
      uid: 501,
      user: 'me',
      headless: false,
      launch: launch(tempDir),
    };

    expect(await uninstallService(input, tools())).toBe('No sandwright service is installed.');
  });
});
