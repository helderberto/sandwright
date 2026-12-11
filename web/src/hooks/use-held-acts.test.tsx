import { act, renderHook } from '@testing-library/react';

import type { ToastInput } from '@/lib/run-actions';

import { HOLD_MS, useHeldActs } from './use-held-acts';
import type { QuickActs } from './use-quick-acts';

const setup = () => {
  const quick: QuickActs = {
    act: vi.fn(async () => undefined),
    hidden: new Set(),
    failures: new Map(),
    stalled: new Set(),
  };
  const show = vi.fn<(toasts: readonly ToastInput[]) => void>();
  const hook = renderHook(() => useHeldActs({ quick, show }));
  return { ...hook, quick, show };
};

const request = { action: 'retry', id: 'a' } as const;

beforeEach(() => {
  vi.useFakeTimers();
});

describe('useHeldActs', () => {
  it('holds an action for 5 seconds, then sends it', () => {
    const { result, quick, show } = setup();

    act(() => {
      result.current.hold(request, 'Retrying a.');
    });

    expect(result.current.held).toStrictEqual(new Set(['a']));
    expect(show).toHaveBeenCalledWith([expect.objectContaining({ text: 'Retrying a.' })]);
    expect(quick.act).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(HOLD_MS);
    });
    expect(quick.act).toHaveBeenCalledWith(request);
    expect(result.current.held).toStrictEqual(new Set());
  });

  it('lets its Undo toast go once the action is sent, when Undo no longer can', () => {
    const { result, show } = setup();

    act(() => {
      result.current.hold(request, 'Retrying a.');
    });

    expect(show).toHaveBeenCalledWith([expect.objectContaining({ lasts: HOLD_MS })]);
    act(() => {
      vi.advanceTimersByTime(HOLD_MS);
    });
  });

  it("sends nothing once the toast's Undo is pressed", () => {
    const { result, quick, show } = setup();

    act(() => {
      result.current.hold(request, 'Retrying a.');
    });
    act(() => {
      show.mock.calls[0]?.[0][0]?.undo?.();
      vi.advanceTimersByTime(HOLD_MS);
    });

    expect(quick.act).not.toHaveBeenCalled();
    expect(result.current.held).toStrictEqual(new Set());
  });

  it('holds nothing when the page cannot write', () => {
    const show = vi.fn();
    const { result } = renderHook(() => useHeldActs({ quick: null, show }));

    act(() => {
      result.current.hold(request, 'Retrying a.');
    });

    expect(show).not.toHaveBeenCalled();
    expect(result.current.held).toStrictEqual(new Set());
  });
});
