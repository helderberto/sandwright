import { useEffect, useState } from 'react';

import { parseInsightsQuery, type InsightsQuery } from '@/lib/insights-query';

const read = (): InsightsQuery => parseInsightsQuery(window.location.search);

// The Insights page's choices, kept in the URL so a link opens the same view.
export const useInsightsQuery = (): InsightsQuery => {
  const [query, setQuery] = useState(read);

  useEffect(() => {
    const sync = () => {
      setQuery(read());
    };
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('popstate', sync);
    };
  }, []);

  return query;
};
