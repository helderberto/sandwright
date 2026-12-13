import { join } from 'node:path';
import { it } from '#/test-support';
import { installService } from './install-service.ts';

const input = (home: string, platform: NodeJS.Platform) => ({
  platform,
  home,
  uid: 501,
  user: 'me',
  headless: false,
  launch: {
    node: '/opt/node/bin/node',
    bin: '/opt/sandwright/bin/sandwright.js',
    path: '/opt/node/bin:/usr/bin',
    logPath: join(home, 'service.log'),
    watch: true,
    lan: false,
  },
});

const tools = ({ running }: { running: boolean }) => {
  const reply = async (args: readonly string[]) => {
    const asks = args.includes('print') || args.includes('is-active');
    if (asks && !running) {
      throw new Error('not running');
    }
    return '';
  };
  return { launchctl: vi.fn(reply), systemctl: vi.fn(reply), loginctl: vi.fn(async () => '') };
};

describe('installService over a running service', () => {
  it('says how to switch launchd to the new copy, since it keeps the one it loaded', async ({
    tempDir,
  }) => {
    const fakes = tools({ running: true });

    const message = await installService(input(tempDir, 'darwin'), fakes);

    const path = join(tempDir, 'Library', 'LaunchAgents', 'dev.sandwright.agent.plist');
    expect(fakes.launchctl).toHaveBeenCalledWith(['print', 'gui/501/dev.sandwright.agent']);
    expect(message).toContain(
      `launchd still runs the copy it loaded before. To switch now, while no run is going: launchctl bootout gui/501 ${path} && launchctl bootstrap gui/501 ${path}`,
    );
  });

  it('adds nothing when launchd has no copy loaded', async ({ tempDir }) => {
    const message = await installService(input(tempDir, 'darwin'), tools({ running: false }));

    expect(message).not.toContain('launchd still runs');
  });

  it('says how to restart a running systemd service on the new unit', async ({ tempDir }) => {
    const fakes = tools({ running: true });

    const message = await installService(input(tempDir, 'linux'), fakes);

    expect(fakes.systemctl).toHaveBeenCalledWith(['--user', 'is-active', 'sandwright.service']);
    expect(message).toContain(
      'The running service keeps its old command. To switch now, while no run is going: systemctl --user restart sandwright.service',
    );
  });
});
