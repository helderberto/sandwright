import { act, renderHook } from '@testing-library/react';

import { LOADING_DELAY_MS, useToasts, type Settle } from './use-toasts';

describe('useToasts', () => {
  it('shows toasts with ids of their own, and dismisses one', () => {
    const { result } = renderHook(() => useToasts());

    act(() => {
      result.current.show([{ kind: 'success', text: 'one' }]);
      result.current.show([
        { kind: 'error', text: 'two' },
        { kind: 'error', text: 'three' },
      ]);
    });
    act(() => {
      result.current.dismiss(1);
    });

    expect(result.current.toasts).toEqual([
      { id: 0, kind: 'success', text: 'one' },
      { id: 2, kind: 'error', text: 'three' },
    ]);
  });

  it('replaces an identical toast and keeps at most three', () => {
    const { result } = renderHook(() => useToasts());

    act(() => {
      result.current.show([{ kind: 'error', text: 'same' }]);
      result.current.show([{ kind: 'error', text: 'same' }]);
    });
    expect(result.current.toasts).toHaveLength(1);

    act(() => {
      ['a', 'b', 'c', 'd'].forEach((text) => {
        result.current.show([{ kind: 'success', text }]);
      });
    });
    expect(result.current.toasts.map((toast) => toast.text)).toEqual(['b', 'c', 'd']);
  });

  describe('loading', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it('shows nothing for an action that answers within the delay', () => {
      const { result } = renderHook(() => useToasts());

      act(() => {
        const settle = result.current.loading('Continuing #1…');
        vi.advanceTimersByTime(LOADING_DELAY_MS - 1);
        settle([{ kind: 'success', text: 'Continued.' }]);
      });

      expect(result.current.toasts.map((toast) => toast.kind)).toEqual(['success']);
    });

    it('shows a loading toast after the delay, then the outcome in its place', () => {
      const { result } = renderHook(() => useToasts());
      const settled: Settle[] = [];

      act(() => {
        result.current.show([{ kind: 'success', text: 'earlier' }]);
        settled.push(result.current.loading('Continuing #1…'));
        vi.advanceTimersByTime(LOADING_DELAY_MS);
      });
      expect(result.current.toasts.map((toast) => toast.kind)).toEqual(['success', 'loading']);

      act(() => {
        result.current.show([{ kind: 'success', text: 'later' }]);
        settled[0]?.([{ kind: 'error', text: 'refused' }]);
      });

      expect(result.current.toasts.map((toast) => toast.text)).toEqual([
        'earlier',
        'refused',
        'later',
      ]);
    });

    it('removes the loading toast when there is no outcome to show', () => {
      const { result } = renderHook(() => useToasts());

      act(() => {
        const settle = result.current.loading('Continuing…');
        vi.advanceTimersByTime(LOADING_DELAY_MS);
        settle([]);
      });

      expect(result.current.toasts).toEqual([]);
    });
  });
});
