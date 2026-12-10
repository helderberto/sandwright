import { sandboxEnv } from './sandbox-env.ts';

const box = { home: '/p/home', tmp: '/p/tmp', bin: '/p/bin' };

describe('sandboxEnv', () => {
  it('holds only the spec env plus the fixed HOME, TMPDIR and PATH', () => {
    const env = sandboxEnv({ env: { A: '1' }, box, pathDirs: ['/opt/tool/bin'] });

    expect(env).toEqual({
      A: '1',
      HOME: '/p/home',
      TMPDIR: '/p/tmp',
      PATH: '/p/bin:/opt/tool/bin:/usr/local/bin:/usr/bin:/bin',
    });
  });

  it('lets a spec env not override the fixed three', () => {
    const env = sandboxEnv({
      env: { HOME: '/root', PATH: '/evil', TMPDIR: '/evil' },
      box,
      pathDirs: [],
    });

    expect(env.HOME).toBe('/p/home');
    expect(env.TMPDIR).toBe('/p/tmp');
    expect(env.PATH).toBe('/p/bin:/usr/local/bin:/usr/bin:/bin');
  });

  it("adds a platform's own vars, below the spec env", () => {
    const env = sandboxEnv({
      env: { B: 'spec' },
      box,
      pathDirs: [],
      platform: { A: 'sandbox', B: 'sandbox' },
    });

    expect(env).toMatchObject({ A: 'sandbox', B: 'spec' });
  });
});

describe('sandboxEnv, locked', () => {
  it('points every proxy variable at the bridge', () => {
    const env = sandboxEnv({ env: {}, box, pathDirs: [], locked: true });

    expect(env.HTTPS_PROXY).toBe('http://127.0.0.1:3128');
    expect(env.HTTP_PROXY).toBe('http://127.0.0.1:3128');
    expect(env.ALL_PROXY).toBe('http://127.0.0.1:3128');
    expect(env.NODE_USE_ENV_PROXY).toBe('1');
  });

  it('lets a spec env not clear them', () => {
    const env = sandboxEnv({
      env: { HTTPS_PROXY: '', NO_PROXY: '*' },
      box,
      pathDirs: [],
      locked: true,
    });

    expect(env.HTTPS_PROXY).toBe('http://127.0.0.1:3128');
    expect(env.NO_PROXY).toBe('localhost,127.0.0.1,::1');
  });

  ['0', ''].forEach((value) => {
    it(`lets a spec env turn off NODE_USE_ENV_PROXY with ${JSON.stringify(value)}`, () => {
      const env = sandboxEnv({
        env: { NODE_USE_ENV_PROXY: value },
        box,
        pathDirs: [],
        locked: true,
      });

      expect(env.NODE_USE_ENV_PROXY).toBe(value);
      expect(env.HTTPS_PROXY).toBe('http://127.0.0.1:3128');
    });
  });

  it('keeps NODE_USE_ENV_PROXY on for any other spec value', () => {
    const env = sandboxEnv({
      env: { NODE_USE_ENV_PROXY: 'false' },
      box,
      pathDirs: [],
      locked: true,
    });

    expect(env.NODE_USE_ENV_PROXY).toBe('1');
  });

  it('keeps loopback off the proxy, which refuses it, in both spellings', () => {
    const env = sandboxEnv({ env: {}, box, pathDirs: [], locked: true });

    expect(env.NO_PROXY).toBe('localhost,127.0.0.1,::1');
    expect(env.no_proxy).toBe(env.NO_PROXY);
  });

  it('points at the proxy port when it listens on the host loopback', () => {
    const env = sandboxEnv({ env: {}, box, pathDirs: [], locked: true, proxyPort: 41_000 });

    expect(env.HTTPS_PROXY).toBe('http://127.0.0.1:41000');
    expect(env.ALL_PROXY).toBe('http://127.0.0.1:41000');
  });

  it('sets none when open', () => {
    expect(sandboxEnv({ env: {}, box, pathDirs: [] }).HTTPS_PROXY).toBeUndefined();
  });
});
