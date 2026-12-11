import { type ReactNode } from 'react';

import { ArrowIcon } from '@/layout/icons';
import { REPO_URL } from '@/config';
import { STRINGS } from '@/strings';
import { type DocHeading, type DocPage, type NavGroup, type NavLink } from './content';

export const pageHref = (page: string): string => `/docs/${page}/`;

interface SidebarProps {
readonly nav: readonly NavGroup[];
  readonly current: string;
}

export function Sidebar({
  nav,
  current,
}: SidebarProps) {
  return (
    <nav className="side" aria-label="Docs">
      <span className="side__ind" aria-hidden="true" />
      <button
        type="button"
        className="search-btn side__search"
        data-palette-open
        aria-haspopup="dialog"
      >
        {STRINGS.searchDocs}
        <kbd className="kbd" aria-hidden="true">
          ⌘K
        </kbd>
      </button>
      {nav.map(({ heading, links }) => (
        <section key={heading}>
          <h2 className="eyebrow">{heading}</h2>
          <ul>
            {links.map(({ page, label }) => (
              <li key={page}>
                <a href={pageHref(page)} aria-current={page === current ? 'page' : undefined}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}

interface TocProps {
readonly headings: readonly DocHeading[]
}

export function Toc({ headings }: TocProps) {
  if (headings.length === 0) {
    return <aside className="toc" aria-hidden="true" />;
  }
  return (
    <aside className="toc">
      <nav aria-label={STRINGS.onThisPage}>
        <span className="toc__ind" aria-hidden="true" />
        <h2 className="eyebrow">{STRINGS.onThisPage}</h2>
        <ul>
          {headings
            .filter(({ depth }) => depth === 2)
            .map(({ id, text }) => (
              <li key={id}>
                <a href={`#${id}`}>{text}</a>
              </li>
            ))}
        </ul>
      </nav>
    </aside>
  );
}

interface PagerLinkProps {
readonly link: NavLink | undefined;
  readonly rel: 'prev' | 'next';
}

function PagerLink({
  link,
  rel,
}: PagerLinkProps) {
  if (link === undefined) {
    return <span />;
  }
  return (
    <a className={`pager__${rel} row-link`} href={pageHref(link.page)} rel={rel}>
      <span className="eyebrow">{rel === 'prev' ? STRINGS.previous : STRINGS.next}</span>
      <span className="pager__title">
        {link.label}
        {rel === 'next' ? (
          <span className="arr" aria-hidden="true">
            <ArrowIcon />
          </span>
        ) : null}
      </span>
    </a>
  );
}

interface ArticleProps {
  readonly doc: DocPage;
  readonly group: string;
  readonly prev: NavLink | undefined;
  readonly next: NavLink | undefined;
  readonly children?: ReactNode;
}

export function Article({ doc, group, prev, next, children }: ArticleProps) {
  return (
    <article className="prose">
      <p className="crumbs">
        <a href="/docs/">Docs</a> / {group}
      </p>
      <div dangerouslySetInnerHTML={{ __html: doc.html }} />
      {children}
      <nav className="pager" aria-label="Pages">
        <PagerLink link={prev} rel="prev" />
        <PagerLink link={next} rel="next" />
      </nav>
      <p className="edit">
        <a className="u" href={`${REPO_URL}/blob/main/docs/${doc.page}.md`}>
          {STRINGS.editPage}
        </a>
        {' · '}
        <a className="u" href={`/docs/${doc.page}.md`}>
          {STRINGS.rawPage}
        </a>
      </p>
    </article>
  );
}
