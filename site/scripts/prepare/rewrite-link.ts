import { posix } from 'node:path';

export const REPO_URL = 'https://github.com/helderberto/sandwright';

const ABSOLUTE = /^([a-z][a-z0-9+.-]*:|\/\/|#|\/)/i;

export const pageUrl = (page: string): string => {
  return page === 'index' ? '/docs/' : `/docs/${page}/`;
};

export const rewriteLink = (href: string, from: string): string => {
  if (ABSOLUTE.test(href)) {
    return href;
  }
  const [path = '', hash] = href.split('#');
  const suffix = hash === undefined ? '' : `#${hash}`;
  const target = posix.normalize(posix.join(posix.dirname(from), path));
  if (target.startsWith('..')) {
    return `${REPO_URL}/blob/main/${target.slice(3)}${suffix}`;
  }
  if (target.endsWith('.md')) {
    return pageUrl(target.slice(0, -3)) + suffix;
  }
  if (target.startsWith('assets/')) {
    return `/docs/${target}${suffix}`;
  }
  return `${REPO_URL}/blob/main/docs/${target}${suffix}`;
};
