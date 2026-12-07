import { act, renderHook } from '@testing-library/react';

import { useToasts } from './use-toasts';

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
});
