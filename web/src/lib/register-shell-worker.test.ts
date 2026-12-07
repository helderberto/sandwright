import { registerShellWorker } from './register-shell-worker';

const WORKER = '/assets/shell-worker-abc.js';

describe('registerShellWorker', () => {
  it('registers the worker for the whole dashboard, named for this build', () => {
    const register = vi.fn(async () => undefined);

    registerShellWorker({
      navigator: { serviceWorker: { register } },
      workerUrl: WORKER,
      build: '/assets/index-1.js',
    });

    expect(register).toHaveBeenCalledWith(
      '/assets/shell-worker-abc.js?build=%2Fassets%2Findex-1.js',
      { scope: '/' },
    );
  });

  it('registers a new worker for a new build', () => {
    const register = vi.fn<(url: string) => Promise<undefined>>(async () => undefined);
    const navigator = { serviceWorker: { register } };

    registerShellWorker({ navigator, workerUrl: WORKER, build: '/assets/index-1.js' });
    registerShellWorker({ navigator, workerUrl: WORKER, build: '/assets/index-2.js' });

    const [first, second] = register.mock.calls.map(([url]) => url);
    expect(first).not.toBe(second);
  });

  it('does nothing where the browser offers no service worker, as over plain HTTP on the LAN', () => {
    expect(() => {
      registerShellWorker({ navigator: {}, workerUrl: WORKER, build: 'b' });
    }).not.toThrow();
  });

  it('swallows a refused registration: the page works without it', async () => {
    const register = vi.fn(async () => Promise.reject(new Error('SecurityError')));

    registerShellWorker({
      navigator: { serviceWorker: { register } },
      workerUrl: WORKER,
      build: 'b',
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(register).toHaveBeenCalledOnce();
  });
});
