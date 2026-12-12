import { join } from 'node:path';
import { it } from '#/test-support';
import { installService } from './install-service.ts';
import { serviceStatus } from './service-status.ts';

const input = ({ home, lan }: { home: string; lan: boolean }) => ({
  platform: 'darwin' as const,
  home,
  uid: 501,
  user: 'me',
  headless: false,
  launch: {
    node: '/opt/node/bin/node',
    bin: '/opt/sandwright/bin/sandwright.js',
    path: '/usr/bin',
    logPath: join(home, 'service.log'),
    watch: false,
    lan,
  },
});

const tools = () => ({
  launchctl: vi.fn(async () => Promise.reject(new Error('not loaded'))),
  systemctl: vi.fn(async () => ''),
  loginctl: vi.fn(async () => ''),
});

describe('serviceStatus', () => {
  it('says LAN is on when the service starts dashboard --lan', async ({ tempDir }) => {
    await installService(input({ home: tempDir, lan: true }), tools());
    const path = join(tempDir, 'Library', 'LaunchAgents', 'dev.sandwright.agent.plist');

    expect(await serviceStatus(input({ home: tempDir, lan: false }))).toBe(
      `Installed: ${path}\nLAN: on. To pair a phone: sandwright dashboard pair`,
    );
  });

  it('says LAN is off, and how to turn it on', async ({ tempDir }) => {
    await installService(input({ home: tempDir, lan: false }), tools());

    expect(await serviceStatus(input({ home: tempDir, lan: false }))).toContain(
      'LAN: off. To open the dashboard to your phone: sandwright service install --lan',
    );
  });

  it('says so when nothing is installed', async ({ tempDir }) => {
    expect(await serviceStatus(input({ home: tempDir, lan: false }))).toBe(
      'No sandwright service is installed. Add one: sandwright service install [--lan]',
    );
  });
});
