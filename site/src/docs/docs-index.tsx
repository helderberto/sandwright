import { ArrowIcon } from '@/layout/icons';
import { type DocsData } from './content';
import { pageHref } from './docs-layout';

interface DocsIndexProps {
readonly data: DocsData
}

export function DocsIndex({ data }: DocsIndexProps) {
  const { guides, built } = data.index;
  return (
    <div className="pad docs-index">
      <p className="crumbs">Docs</p>
      <h1>sandwright docs</h1>
      <p className="lede">
        New here? Install sandwright and run your first task with Getting started. Then read the
        guides in order: each page ends with a link to the next.
      </p>
      <ol className="index-list">
        {guides.map(({ page, label, about }, position) => (
          <li key={page}>
            <a className="row" href={pageHref(page)}>
              <span className="row__n m-dim">{String(position + 1).padStart(2, '0')}</span>
              <span className="row__main">
                <span className="row__title">{label}</span>
                <span className="row__about">{about}</span>
              </span>
              <span className="arr" aria-hidden="true">
                <ArrowIcon />
              </span>
            </a>
          </li>
        ))}
      </ol>
      <h2>How it’s built</h2>
      <ul className="index-list">
        {built.map(({ page, label, about }) => (
          <li key={page}>
            <a className="row" href={pageHref(page)}>
              <span className="row__main">
                <span className="row__title">{label}</span>
                <span className="row__about">{about}</span>
              </span>
              <span className="arr" aria-hidden="true">
                <ArrowIcon />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="lede">
        Stuck? Wondering about cost, servers or Windows? Start with the <a href="/docs/faq/">FAQ</a>
        , then run <code>sandwright doctor</code>.
      </p>
    </div>
  );
}
