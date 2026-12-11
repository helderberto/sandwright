import { renderHook, waitFor } from '@testing-library/react';

import { usePullStates } from './use-pull-states';

const PR = 'https://github.com/me/app/pull/1';

describe('usePullStates', () => {
  it("reads each pull request's state from the server", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ pulls: { [PR]: 'merged' } })),
    );

    const { result } = renderHook(() => usePullStates());

    await waitFor(() => {
      expect(result.current).toEqual({ [PR]: 'merged' });
    });
    expect(fetch).toHaveBeenCalledWith('/api/pulls', expect.anything());
  });

  it('knows no states when the server cannot say', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const { result } = renderHook(() => usePullStates());

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
    expect(result.current).toEqual({});
  });
});
