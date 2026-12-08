import { renderHook } from '@testing-library/react';

import { usePhoneLayout } from './use-phone-layout';

const stubMedia = (matches: (query: string) => boolean) => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: matches(query),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
};

describe('usePhoneLayout', () => {
  it('is on under 640px wide or with a coarse pointer', () => {
    stubMedia((query) => query === '(max-width: 639px), (pointer: coarse)');

    expect(renderHook(() => usePhoneLayout()).result.current).toBe(true);
  });

  it('is off on a desk', () => {
    stubMedia(() => false);

    expect(renderHook(() => usePhoneLayout()).result.current).toBe(false);
  });
});
