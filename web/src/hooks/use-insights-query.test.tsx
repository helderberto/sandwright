import { act, renderHook } from '@testing-library/react';

import { navigate } from './use-page';
import { useInsightsQuery } from './use-insights-query';

describe('useInsightsQuery', () => {
  it('follows the URL', () => {
    window.history.replaceState(null, '', '/insights');
    const { result } = renderHook(() => useInsightsQuery());

    act(() => {
      navigate('/insights?project=%2Frepo&show=cost');
    });

    expect(result.current).toEqual({ project: '/repo', show: 'cost', agent: null, model: null });
  });
});
