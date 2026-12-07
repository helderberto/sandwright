import { actionUrl, postAction, postEach } from './post-action';

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

const reply = (body: unknown, status = 200) => Response.json(body, { status });

describe('actionUrl', () => {
  it.each([
    ['stop', 'a b', '/api/runs/a%20b/stop'],
    ['retry', 'a', '/api/runs/a/retry'],
    ['continue', 'a', '/api/runs/a/continue'],
    ['discard', 'a', '/api/runs/a/discard'],
    ['resolve', 'a', '/api/runs/a/resolve'],
    ['stopBatch', 'b1', '/api/batches/b1/stop'],
  ] as const)('posts %s of %s to %s', (action, id, url) => {
    expect(actionUrl({ action, id })).toBe(url);
  });
});

describe('postAction', () => {
  it('posts the body with the token, and returns the answer whole', async () => {
    const answer = { ok: true, applied: false, commits: ['a1 Add login'], message: 'Would delete' };
    const fetchMock = vi.fn().mockResolvedValue(reply(answer));
    vi.stubGlobal('fetch', fetchMock);

    const outcome = await postAction({
      request: { action: 'discard', id: 'a', body: { confirm: false } },
      token: TOKEN,
    });

    expect(outcome).toEqual(answer);
    expect(fetchMock).toHaveBeenCalledWith('/api/runs/a/discard', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-sandwright-csrf': TOKEN },
      body: '{"confirm":false}',
    });
  });

  it('names the action when the server turns the page away', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ error: 'Forbidden' }, 403)));

    await expect(
      postAction({ request: { action: 'stopBatch', id: 'b1', body: {} }, token: TOKEN }),
    ).resolves.toEqual({
      ok: false,
      reason:
        'The dashboard refused to stop batch b1 (Forbidden). Reload the page: it may have restarted.',
    });
  });

  it('says when the dashboard is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(
      postAction({ request: { action: 'retry', id: 'a', body: {} }, token: TOKEN }),
    ).resolves.toEqual({ ok: false, reason: "Couldn't reach the dashboard to retry a." });
  });
});

describe('postEach', () => {
  it('posts one request after another', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply({ ok: true, message: 'Retrying a' }))
      .mockResolvedValueOnce(reply({ ok: false, reason: 'b is running' }, 409));
    vi.stubGlobal('fetch', fetchMock);

    const results = await postEach({
      requests: [
        { action: 'retry', id: 'a', body: {} },
        { action: 'retry', id: 'b', body: {} },
      ],
      token: TOKEN,
    });

    expect(results).toEqual([
      { ok: true, message: 'Retrying a' },
      { ok: false, reason: 'b is running' },
    ]);
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/runs/b/retry', expect.anything());
  });
});
