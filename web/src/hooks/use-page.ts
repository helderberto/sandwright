import { useEffect, useState, type MouseEvent } from 'react';

export type Page = 'runs' | 'settings';

export const SETTINGS_PATH = '/settings';

const readPage = (): Page => (window.location.pathname === SETTINGS_PATH ? 'settings' : 'runs');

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
