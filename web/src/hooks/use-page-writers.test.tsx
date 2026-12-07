import { renderHook } from '@testing-library/react';

import { usePageWriters } from './use-page-writers';

const addToken = () => {
  const meta = document.createElement('meta');
  meta.name = 'sandwright-csrf';
  meta.content = ['csrf', 'f'.repeat(24)].join('-');
  document.head.append(meta);
  onTestFinished(() => {
    meta.remove();
  });
};

describe('usePageWriters', () => {
  it('offers every writer when the page has a write token', () => {
    addToken();
    const { result } = renderHook(() => usePageWriters([]));

    expect(result.current.onAct).not.toBeNull();
    expect(result.current.onResolve).not.toBeNull();
    expect(result.current.onBulk).not.toBeNull();
    expect(result.current.quick).not.toBeNull();
  });

  it('offers none without one, as in LAN mode', () => {
    const { result } = renderHook(() => usePageWriters([]));

    expect(result.current).toMatchObject({
      onAct: null,
      onResolve: null,
      onBulk: null,
      quick: null,
    });
  });
});
