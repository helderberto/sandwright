import { createResolve, readCsrfToken, resolveRuns, resolveToasts } from './run-actions';

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

const reply = (body: unknown, status = 200) => Response.json(body, { status });

describe('readCsrfToken', () => {
  const page = (meta: { content: string } | null) => {
    const querySelector = vi.fn().mockReturnValue(meta);
    vi.stubGlobal('document', { querySelector });
    return querySelector;
  };

  it('reads the token the server put in the page', () => {
    const querySelector = page({ content: TOKEN });

    expect(readCsrfToken()).toBe(TOKEN);
    expect(querySelector).toHaveBeenCalledWith('meta[name="sandwright-csrf"]');
  });

  it('gives null when the page has none, as in LAN mode', () => {
    page(null);

    expect(readCsrfToken()).toBeNull();
  });
});

describe('resolveRuns', () => {
  it('posts each run with the reason and the token, one after another', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply({ ok: true, message: 'Resolved a' }))
      .mockResolvedValueOnce(reply({ ok: false, reason: 'b is done' }, 409));
    vi.stubGlobal('fetch', fetchMock);

    const results = await resolveRuns({ ids: ['a', 'b c'], reason: 'fixed', token: TOKEN });

    expect(results).toEqual([
      { ok: true, message: 'Resolved a' },
      { ok: false, reason: 'b is done' },
    ]);
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/runs/a/resolve', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-sandwright-csrf': TOKEN },
      body: '{"reason":"fixed"}',
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/runs/b%20c/resolve', expect.anything());
  });

  it('says to reload when the server turns the page away', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ error: 'Forbidden' }, 403)));

    await expect(resolveRuns({ ids: ['a'], reason: null, token: TOKEN })).resolves.toEqual([
      {
        ok: false,
        reason:
          'The dashboard refused to resolve a (Forbidden). Reload the page: it may have restarted.',
      },
    ]);
  });

  it('says when the dashboard is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(resolveRuns({ ids: ['a'], reason: null, token: TOKEN })).resolves.toEqual([
      { ok: false, reason: "Couldn't reach the dashboard to resolve a." },
    ]);
  });
});

describe('resolveToasts', () => {
  it('shows the message of a single run', () => {
    expect(resolveToasts([{ ok: true, message: 'Resolved a: done.' }])).toEqual([
      { kind: 'success', text: 'Resolved a: done.' },
    ]);
  });

  it('sums up several runs, and shows each refusal with its reason', () => {
    expect(
      resolveToasts([
        { ok: true, message: 'Resolved a' },
        { ok: true, message: 'Resolved b' },
        { ok: false, reason: 'c is done' },
      ]),
    ).toEqual([
      { kind: 'success', text: 'Resolved 2 runs.' },
      { kind: 'error', text: 'c is done' },
    ]);
  });
});

describe('createResolve', () => {
  it('gives nothing to call without a token', () => {
    expect(createResolve({ token: null, show: vi.fn() })).toBeNull();
  });

  it('resolves the runs, then shows the toasts', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ ok: true, message: 'Resolved a' })));
    const show = vi.fn();

    await createResolve({ token: TOKEN, show })?.(['a'], null);

    expect(show).toHaveBeenCalledWith([{ kind: 'success', text: 'Resolved a' }]);
  });
});
