import { useEffect, useState, type MouseEvent } from 'react';

export type Page = 'runs' | 'settings' | 'run' | 'projects';

export const SETTINGS_PATH = '/settings';

// The morning report page is gone: its old links land on the runs page.
const RETIRED_REPORT_PATH = '/report';

export const PROJECTS_PATH = '/projects';

const RUN_PATH = '/runs/';

export const runPagePath = (id: string): string => `${RUN_PATH}${encodeURIComponent(id)}`;

const readRunId = (): string | null => {
  const { pathname } = window.location;
  return pathname.startsWith(RUN_PATH) && pathname.length > RUN_PATH.length
    ? decodeURIComponent(pathname.slice(RUN_PATH.length))
    : null;
};

const readPage = (): Page => {
  if (window.location.pathname === SETTINGS_PATH) {
    return 'settings';
  }
  if (window.location.pathname === RETIRED_REPORT_PATH) {
    window.history.replaceState(null, '', '/');
  }
  if (window.location.pathname === PROJECTS_PATH) {
    return 'projects';
  }
  return readRunId() === null ? 'runs' : 'run';
};

// A pushState fires no popstate: send one, so every view reading the URL follows.
export const navigate = (url: string): void => {
  window.history.pushState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
};

// A plain click moves inside the page. A modified one opens the link as the browser does.
export const followLink = (event: MouseEvent<HTMLAnchorElement>): void => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  navigate(event.currentTarget.getAttribute('href') ?? '/');
};

export const usePage = (): Page => {
  const [page, setPage] = useState<Page>(readPage);

  useEffect(() => {
    const sync = () => {
      setPage(readPage());
    };
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('popstate', sync);
    };
  }, []);

  return page;
};

// The id of the run whose page is open, or null on any other page.
export const useRunPageId = (): string | null => {
  const [id, setId] = useState(readRunId);

  useEffect(() => {
    const sync = () => {
      setId(readRunId());
    };
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('popstate', sync);
    };
  }, []);

  return id;
};
