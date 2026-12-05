import { useEffect } from 'react';

import { faviconHref } from '@/lib/favicon';
import { documentTitle } from '@/lib/notify';

// "(2) sandwright" and a dot on the favicon while runs need attention.
export const useAttentionBadge = (attention: number): void => {
  useEffect(() => {
    document.title = documentTitle(attention);
    document.querySelector('link[rel="icon"]')?.setAttribute('href', faviconHref(attention > 0));
  }, [attention]);
};
