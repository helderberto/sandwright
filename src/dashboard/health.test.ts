import { health } from './health.ts';

describe('health', () => {
  it('reports the running version as installed when nothing else is known', async () => {
    expect(await health({ version: '1.0.0' })).toEqual({
      ok: true,
      version: '1.0.0',
      installed: '1.0.0',
      outdated: false,
    });
  });

  it('flags an installed version that differs from the running one', async () => {
    expect(await health({ version: '1.0.0', installedVersion: async () => '1.1.0' })).toEqual({
      ok: true,
      version: '1.0.0',
      installed: '1.1.0',
      outdated: true,
    });
  });

  it('names the page build it serves, so an open page can tell a new one', async () => {
    expect(await health({ version: '1.0.0', build: async () => '1.0.0 42' })).toMatchObject({
      build: '1.0.0 42',
    });
  });
});

describe('health server', () => {
  const stats = () => ({ load: 3.2, cores: 12 });

  it('reports when the server started, how it is reached and how busy the machine is', async () => {
    const reply = await health({
      version: '1.0.0',
      startedAt: 1_000,
      port: 4477,
      lan: { hostnames: ['my-mac.local', '192.168.1.20'] },
      hostStats: stats,
    });

    expect(reply.server).toEqual({
      startedAt: new Date(1_000).toISOString(),
      reach: {
        mode: 'lan',
        urls: ['http://my-mac.local:4477/', 'http://192.168.1.20:4477/'],
      },
      load: 3.2,
      cores: 12,
    });
  });

  it('names the remote domain over HTTPS', async () => {
    const reply = await health({
      version: '1.0.0',
      startedAt: 1_000,
      port: 4477,
      remote: { config: { hostname: 'runs.example.com' } },
      hostStats: stats,
    });

    expect(reply.server?.reach).toEqual({ mode: 'remote', urls: ['https://runs.example.com/'] });
  });

  it('is reached on localhost alone without --lan or --remote', async () => {
    const reply = await health({
      version: '1.0.0',
      startedAt: 1_000,
      port: 4477,
      hostStats: stats,
    });

    expect(reply.server?.reach).toEqual({ mode: 'local', urls: ['http://localhost:4477/'] });
  });

  it('leaves the server out when its start is unknown', async () => {
    expect((await health({ version: '1.0.0' })).server).toBeUndefined();
  });
});
