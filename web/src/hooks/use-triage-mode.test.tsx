import { act, renderHook } from '@testing-library/react';

import { makeRun } from '@/test-support/make-run';

import { useTriageMode } from './use-triage-mode';

describe('useTriageMode', () => {
  it('starts closed', () => {
    const { result } = renderHook(() => useTriageMode(() => []));

    expect(result.current.ids).toBeNull();
  });

  it('opens on the runs needing attention then, and closes', () => {
    const { result } = renderHook(() =>
      useTriageMode(() => [makeRun({ id: 'a' }), makeRun({ id: 'b' })]),
    );

    act(() => {
      result.current.open();
    });
    expect(result.current.ids).toStrictEqual(['a', 'b']);
    act(() => {
      result.current.close();
    });

    expect(result.current.ids).toBeNull();
  });
});
