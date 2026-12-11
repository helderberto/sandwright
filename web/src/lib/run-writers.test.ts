import { immediateActivity } from '@/test-support/immediate-activity';

import { createAct, createBulk, createResolve, resolveRuns, resolveToasts } from './run-writers';

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

const reply = (body: unknown, status = 200) => Response.json(body, { status });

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
    expect(createResolve({ token: null, activity: immediateActivity(vi.fn()) })).toBeNull();
  });

  it('resolves the runs, then shows the toasts', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ ok: true, message: 'Resolved a' })));
    const show = vi.fn();

    await createResolve({ token: TOKEN, activity: immediateActivity(show) })?.(['a'], null);

    expect(show).toHaveBeenCalledWith([{ kind: 'success', text: 'Resolved a' }]);
  });
});

describe('createAct', () => {
  it('gives nothing to call without a token', () => {
    expect(createAct({ token: null, activity: immediateActivity(vi.fn()) })).toBeNull();
  });

  it('runs the action, shows its result, and returns it', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(reply({ ok: false, reason: 'a is done' }, 409)),
    );
    const show = vi.fn();

    const outcome = await createAct({ token: TOKEN, activity: immediateActivity(show) })?.({
      action: 'continue',
      id: 'a',
      body: {},
    });

    expect(outcome).toEqual({ ok: false, reason: 'a is done' });
    expect(show).toHaveBeenCalledWith([{ kind: 'error', text: 'a is done' }]);
  });

  it('shows no toast for a discard preview: the drawer lists the commits', async () => {
    const preview = {
      ok: true,
      applied: false,
      commits: ['a1 Add login'],
      message: 'Would delete',
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(preview)));
    const show = vi.fn();

    const outcome = await createAct({ token: TOKEN, activity: immediateActivity(show) })?.({
      action: 'discard',
      id: 'a',
      body: { confirm: false },
    });

    expect(outcome).toEqual(preview);
    expect(show).toHaveBeenCalledWith([]);
  });

  it('answers busy, and shows nothing, for work already in flight', async () => {
    const busy = { run: vi.fn().mockResolvedValue(null) };

    const outcome = await createAct({ token: TOKEN, activity: busy })?.({
      action: 'continue',
      id: 'a',
      body: {},
    });

    expect(outcome).toEqual({ ok: false, reason: 'Already in progress.' });
  });
});

describe('createBulk', () => {
  it('gives nothing to call without a token', () => {
    expect(createBulk({ token: null, activity: immediateActivity(vi.fn()) })).toBeNull();
  });

  it('retries each run, and sums up', async () => {
    const fetchMock = vi.fn(async () => reply({ ok: true, message: 'Retrying' }));
    vi.stubGlobal('fetch', fetchMock);
    const show = vi.fn();

    await createBulk({ token: TOKEN, activity: immediateActivity(show) })?.({
      action: 'retry',
      ids: ['a', 'b'],
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/runs/a/retry',
      expect.objectContaining({ body: '{}' }),
    );
    expect(show).toHaveBeenCalledWith([{ kind: 'success', text: 'Retried 2 runs.' }]);
  });

  it('continues each run, and sums up', async () => {
    const fetchMock = vi.fn(async () => reply({ ok: true, message: 'Continuing' }));
    vi.stubGlobal('fetch', fetchMock);
    const show = vi.fn();

    await createBulk({ token: TOKEN, activity: immediateActivity(show) })?.({
      action: 'continue',
      ids: ['a', 'b'],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/runs/b/continue',
      expect.objectContaining({ body: '{}' }),
    );
    expect(show).toHaveBeenCalledWith([{ kind: 'success', text: 'Continued 2 runs.' }]);
  });

  it('discards each run for good: the count was confirmed', async () => {
    const fetchMock = vi.fn(async () => reply({ ok: true, message: 'Deleted' }));
    vi.stubGlobal('fetch', fetchMock);
    const show = vi.fn();

    await createBulk({ token: TOKEN, activity: immediateActivity(show) })?.({
      action: 'discard',
      ids: ['a', 'b'],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/runs/b/discard',
      expect.objectContaining({ body: '{"confirm":true}' }),
    );
    expect(show).toHaveBeenCalledWith([{ kind: 'success', text: 'Discarded 2 runs.' }]);
  });
});
