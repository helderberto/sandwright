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
});
