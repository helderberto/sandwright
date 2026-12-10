import { renderToStaticMarkup } from 'react-dom/server';

import { type DocsData } from './docs/content';
import { Article, Sidebar, Toc } from './docs/docs-layout';
import { DocsIndex } from './docs/docs-index';
import { HomeMain } from './home/page';
import { Footer } from './layout/footer';
import { Header } from './layout/header';
import { Palette, Sheet } from './layout/overlays';
import { pageHead } from './seo/head';
import { breadcrumbs, softwareApplication, techArticle } from './seo/json-ld';
import { STRINGS } from './strings';

export interface RenderedRoute {
  readonly head: string;
  readonly body: string;
}

const flat = (data: DocsData) => data.nav.flatMap(({ links }) => links);

const home = (site: string): RenderedRoute => ({
  head: pageHead({
    site,
    path: '/',
    title: STRINGS.homeTitle,
    description: STRINGS.heroLine,
    jsonLd: [softwareApplication(site, STRINGS.heroLine)],
  }),
  body: renderToStaticMarkup(
    <>
      <Header />
      <HomeMain />
      <Footer />
      <Palette />
      <Sheet nav={[]} />
    </>,
  ),
});

const docsIndex = (site: string, data: DocsData): RenderedRoute => ({
  head: pageHead({
    site,
    path: '/docs/',
    title: `Documentation: ${STRINGS.brand}`,
    description: 'Install sandwright, run your first task, and look up every command and setting.',
    jsonLd: [
      breadcrumbs(site, [
        { name: 'sandwright', path: '/' },
        { name: 'Docs', path: '/docs/' },
      ]),
    ],
  }),
  body: renderToStaticMarkup(
    <>
      <Header />
      <main id="main">
        <DocsIndex data={data} />
      </main>
      <Footer />
      <Palette />
      <Sheet nav={data.nav} />
    </>,
  ),
});

interface Context {
  readonly data: DocsData;
  readonly site: string;
}

const docsPage = ({ site, data }: Context, page: string): RenderedRoute | undefined => {
  const doc = data.pages.find((entry) => entry.page === page);
  if (doc === undefined) {
    return undefined;
  }
  const order = flat(data);
  const at = order.findIndex((link) => link.page === page);
  const group =
    data.nav.find(({ links }) => links.some((link) => link.page === page))?.heading ?? 'Docs';
  const path = `/docs/${page}/`;
  const description = doc.summary.slice(0, 200);
  return {
    head: pageHead({
      site,
      path,
      title: `${doc.title}: ${STRINGS.docsTitle}`,
      description,
      jsonLd: [
        techArticle(site, { title: doc.title, description, path }),
        breadcrumbs(site, [
          { name: 'sandwright', path: '/' },
          { name: 'Docs', path: '/docs/' },
          { name: doc.title, path },
        ]),
      ],
    }),
    body: renderToStaticMarkup(
      <>
        <Header />
        <div className="docs-layout pad">
          <Sidebar nav={data.nav} current={page} />
          <main id="main">
            <Article doc={doc} group={group} prev={order[at - 1]} next={order[at + 1]} />
          </main>
          <Toc headings={doc.headings} />
        </div>
        <Footer />
        <Palette />
        <Sheet nav={data.nav} />
      </>,
    ),
  };
};

const notFound = (site: string): RenderedRoute => ({
  head: `${pageHead({
    site,
    path: '/404.html',
    title: `${STRINGS.notFoundTitle}: ${STRINGS.brand}`,
    description: STRINGS.notFoundLine,
    jsonLd: [],
  })}\n<meta name="robots" content="noindex">`,
  body: renderToStaticMarkup(
    <>
      <Header />
      <main id="main" className="pad">
        <h1>{STRINGS.notFoundTitle}</h1>
        <p>{STRINGS.notFoundLine}</p>
        <p>
          <a className="btn btn-p" href="/">
            {STRINGS.notFoundHome}
          </a>{' '}
          <a className="btn btn-s" href="/docs/">
            {STRINGS.docs}
          </a>
        </p>
      </main>
      <Footer />
      <Palette />
      <Sheet nav={[]} />
    </>,
  ),
});

const renderPage = ({ route, data, site }: Context & { readonly route: string }): RenderedRoute => {
  if (route === '/404.html') {
    return notFound(site);
  }
  if (route === '/') {
    return home(site);
  }
  if (route === '/docs/') {
    return docsIndex(site, data);
  }
  const page = route.replace(/^\/docs\//, '').replace(/\/$/, '');
  const rendered = docsPage({ site, data }, page);
  if (rendered === undefined) {
    throw new Error(`No page for ${route}`);
  }
  return rendered;
};

const NOINDEX = '<meta name="robots" content="noindex">';

export const renderRoute = ({
  indexable = true,
  ...input
}: Context & { readonly route: string; readonly indexable?: boolean }): RenderedRoute => {
  const rendered = renderPage(input);
  if (indexable || rendered.head.includes(NOINDEX)) {
    return rendered;
  }
  return { ...rendered, head: `${rendered.head}\n${NOINDEX}` };
};
