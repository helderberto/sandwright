import { act, renderHook, waitFor } from '@testing-library/react';

import { useViewState } from './use-view-state';

const search = () => window.location.search;

const back = async () => {
  const before = search();
  act(() => {
    window.history.back();
  });
  await waitFor(() => {
    expect(search()).not.toBe(before);
  });
};

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('useViewState', () => {
  describe('Rendering', () => {
    it('reads the view from the URL', () => {
      window.history.replaceState(null, '', '/?tab=running&run=r1');
      const { result } = renderHook(() => useViewState());
      expect(result.current[0]).toMatchObject({ tab: 'running', run: 'r1' });
    });
  });

  describe('User Interactions', () => {
    it('adds a history entry when the project changes or a run opens', () => {
      const { result } = renderHook(() => useViewState());
      const start = window.history.length;

      act(() => {
        result.current[1]({ project: '/code/web' });
      });
      act(() => {
        result.current[1]({ run: 'r1' });
      });

      expect(window.history.length).toBe(start + 2);
      expect(search()).toBe('?project=%2Fcode%2Fweb&run=r1');
    });

    it('replaces the entry on a search keystroke', () => {
      const { result } = renderHook(() => useViewState());
      const start = window.history.length;

      act(() => {
        result.current[1]({ query: 'l' }, 'replace');
      });
      act(() => {
        result.current[1]({ query: 'lo' }, 'replace');
      });

      expect(window.history.length).toBe(start);
      expect(search()).toBe('?q=lo');
      expect(result.current[0].query).toBe('lo');
    });

    it('restores the view on Back and Forward', async () => {
      const { result } = renderHook(() => useViewState());
      act(() => {
        result.current[1]({ project: '/code/web' });
      });
      act(() => {
        result.current[1]({ run: 'r1' });
      });

      await back();
      await waitFor(() => {
        expect(result.current[0]).toMatchObject({ project: '/code/web', run: null });
      });

      act(() => {
        window.history.forward();
      });
      await waitFor(() => {
        expect(result.current[0].run).toBe('r1');
      });
    });
  });

  describe('Edge Cases', () => {
    it('adds no entry when nothing changes', () => {
      const { result } = renderHook(() => useViewState());
      const start = window.history.length;
      act(() => {
        result.current[1]({ tab: 'all' });
      });
      expect(window.history.length).toBe(start);
    });
  });
});
