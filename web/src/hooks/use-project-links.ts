import { useEffect, useState } from 'react';

import { fetchProjectLinks } from '@/lib/api';
import type { ProjectLinks } from '@/lib/types';

// Each repo with runs and its run defaults, asked once.
export const useProjectLinks = (): readonly ProjectLinks[] => {
  const [projects, setProjects] = useState<readonly ProjectLinks[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetchProjectLinks(controller.signal).then(setProjects, () => undefined);
    return () => {
      controller.abort();
    };
  }, []);

  return projects;
};
