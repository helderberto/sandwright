import { act, renderHook } from '@testing-library/react';

import { DEFAULT_VIEW } from '@/lib/view-state';

import { useSummaryWindow, WINDOW_KEY } from './use-summary-window';

beforeEach(() => {
  window.localStorage.clear();
});

describe('useSummaryWindow', () => {
  it('defaults to 24h', () => {
    const { result } = renderHook(() => useSummaryWindow(DEFAULT_VIEW, vi.fn()));
    expect(result.current.value).toBe('24h');
  });

  it('falls back to the stored window, and lets the URL win', () => {
    window.localStorage.setItem(WINDOW_KEY, '7d');
    expect(renderHook(() => useSummaryWindow(DEFAULT_VIEW, vi.fn())).result.current.value).toBe(
      '7d',
    );
    expect(
      renderHook(() => useSummaryWindow({ ...DEFAULT_VIEW, window: '1h' }, vi.fn())).result.current
        .value,
    ).toBe('1h');
  });

  it('ignores a stored value it does not know', () => {
    window.localStorage.setItem(WINDOW_KEY, '1y');
    const { result } = renderHook(() => useSummaryWindow(DEFAULT_VIEW, vi.fn()));
    expect(result.current.value).toBe('24h');
  });

  it('stores a picked window and puts it in the view', () => {
    const changeView = vi.fn();
    const { result } = renderHook(() => useSummaryWindow(DEFAULT_VIEW, changeView));
    act(() => {
      result.current.change('all');
    });

    expect(window.localStorage.getItem(WINDOW_KEY)).toBe('all');
    expect(changeView).toHaveBeenCalledWith({ window: 'all' });
    expect(result.current.value).toBe('all');
  });
});
