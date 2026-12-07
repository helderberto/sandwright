import { renderHook } from '@testing-library/react';

import { useAttentionBadge } from './use-attention-badge';

const icon = () => document.querySelector('link[rel="icon"]');

describe('useAttentionBadge', () => {
  beforeEach(() => {
    document.head.innerHTML = '<link rel="icon" href="/favicon.svg" />';
  });

  it('counts the runs in the title and dots the favicon', () => {
    renderHook(() => {
      useAttentionBadge(3);
    });

    expect(document.title).toBe('(3) sandwright');
    expect(decodeURIComponent(icon()?.getAttribute('href') ?? '')).toContain('<circle cx="80"');
  });

  it('keeps the plain title and favicon when nothing needs attention', () => {
    renderHook(() => {
      useAttentionBadge(0);
    });

    expect(document.title).toBe('sandwright');
    expect(decodeURIComponent(icon()?.getAttribute('href') ?? '')).not.toContain('<circle cx="80"');
  });
});
