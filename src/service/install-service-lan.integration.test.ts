import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { installService } from './install-service.ts';

const tools = () => ({
  launchctl: vi.fn(async () => Promise.reject(new Error('not loaded'))),
  systemctl: vi.fn(async () => ''),
  loginctl: vi.fn(async () => ''),
});

describe('installService --lan', () => {
  it('starts dashboard --lan, and says the dashboard opens to the LAN', async ({ tempDir }) => {
    const message = await installService(
      {
        platform: 'darwin',
        home: tempDir,
        uid: 501,
        user: 'me',
        headless: false,
        launch: {
          node: '/opt/node/bin/node',
          bin: '/opt/sandwright/bin/sandwright.js',
          path: '/usr/bin',
          logPath: join(tempDir, 'service.log'),
          watch: false,
          lan: true,
        },
      },
      tools(),
    );
    const plist = await readFile(
      join(tempDir, 'Library', 'LaunchAgents', 'dev.sandwright.agent.plist'),
      'utf8',
    );
    expect(plist).toContain("'/opt/sandwright/bin/sandwright.js' dashboard --lan</string>");
    expect(message).toContain(
      'At each login: sandwright resume --yes, then the dashboard, open to the LAN.',
    );
  });
});
