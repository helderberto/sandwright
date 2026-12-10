import { renderHook, waitFor } from '@testing-library/react';

import { useFollowUps } from './use-follow-ups';

const ITEM = {
  repo: '/a',
  number: 12,
  title: 'Check',
  url: 'https://github.com/me/app/issues/12',
  runId: 'run-1',
  criteria: [{ text: 'a', done: false }],
};

describe('useFollowUps', () => {
  it('reads the open follow-ups from the server', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ followUps: [ITEM] })),
    );

    const { result } = renderHook(() => useFollowUps());

    await waitFor(() => {
      expect(result.current.followUps).toEqual([ITEM]);
    });
    expect(fetch).toHaveBeenCalledWith('/api/follow-ups', expect.anything());
  });

  it('reports a failure through the page writer, with the note', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const onAct = vi.fn(async () => ({ ok: true as const, message: 'Opened' }));

    const { result } = renderHook(() => useFollowUps(onAct));
    await result.current.onFail?.('run-1', 'Safari flips it');

    expect(onAct).toHaveBeenCalledWith({
      action: 'fail',
      id: 'run-1',
      body: { note: 'Safari flips it' },
    });
  });

  it('shows none when the server does not answer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const { result } = renderHook(() => useFollowUps());

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
    expect(result.current.followUps).toEqual([]);
  });
});
