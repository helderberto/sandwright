import { checkService } from './check-service.ts';

const plist = '/Users/me/Library/LaunchAgents/dev.sandwright.agent.plist';

describe('checkService', () => {
  it('says the login service is installed', async () => {
    const exists = vi.fn(async () => true);

    expect(await checkService({ platform: 'darwin', home: '/Users/me', exists })).toEqual({
      id: 'service',
      label: 'Login service',
      status: 'ok',
      detail: `installed: resumes batches at login (${plist})`,
      fix: null,
    });
    expect(exists).toHaveBeenCalledWith(plist);
  });

  it('says how to install it, without failing: it is opt-in', async () => {
    const result = await checkService({
      platform: 'linux',
      home: '/home/me',
      exists: async () => false,
    });

    expect(result).toMatchObject({
      status: 'ok',
      detail: 'not installed: sandwright service install resumes batches after a restart',
    });
  });

  it('says it is not available where there is neither launchd nor systemd', async () => {
    const result = await checkService({ platform: 'win32', home: 'C:\\me', exists: vi.fn() });

    expect(result).toMatchObject({ status: 'ok', detail: 'not available on this platform' });
  });

  it('warns on a headless host: nothing resumes a batch there without it', async () => {
    const result = await checkService({
      platform: 'linux',
      home: '/home/me',
      exists: async () => false,
      headless: true,
    });

    expect(result).toMatchObject({
      status: 'warn',
      detail: 'not installed: the watch and dashboard stop when nobody is logged in',
      fix: 'sandwright service install',
    });
  });

  it('passes on a headless host once it is installed', async () => {
    const result = await checkService({
      platform: 'linux',
      home: '/home/me',
      exists: async () => true,
      headless: true,
    });

    expect(result).toMatchObject({ status: 'ok' });
  });
});
