import { renderHook, waitFor } from '@testing-library/react';

import { fetchHealth } from '@/lib/api';

import { useHealth } from './use-health';

vi.mock('@/lib/api', () => ({ fetchHealth: vi.fn() }));

const healthOf = (build: string) => ({
  ok: true as const,
  version: '1.0.0',
  installed: '1.0.0',
  outdated: false,
  build,
});

describe('useHealth', () => {
  it('asks again when the page comes back into view, as a phone app resumes', async () => {
    vi.mocked(fetchHealth)
      .mockResolvedValueOnce(healthOf('a'))
      .mockResolvedValueOnce(healthOf('b'));
    const { result } = renderHook(() => useHealth());
    await waitFor(() => expect(result.current?.build).toBe('a'));

    document.dispatchEvent(new Event('visibilitychange'));

    await waitFor(() => expect(result.current?.build).toBe('b'));
  });
});
