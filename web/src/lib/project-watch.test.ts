import { setProjectWatch } from './project-watch';

describe('setProjectWatch', () => {
  it('posts the action with the write token', async () => {
    const fetch = vi.fn(() => Promise.resolve(new Response('{"ok":true}')));
    vi.stubGlobal('fetch', fetch);

    expect(await setProjectWatch({ id: '0123456789ab', action: 'pause', token: 'tok' })).toBe(true);
    expect(fetch).toHaveBeenCalledWith('/api/projects/0123456789ab/pause', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-sandwright-csrf': 'tok' },
      body: '{}',
    });
  });

  it('is false when the dashboard refuses or is gone', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('{}', { status: 403 })));
    expect(await setProjectWatch({ id: 'a', action: 'resume', token: 'tok' })).toBe(false);

    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    expect(await setProjectWatch({ id: 'a', action: 'resume', token: 'tok' })).toBe(false);
  });
});
