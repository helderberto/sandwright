import { type DocsData } from './docs/content';
import { renderRoute } from './render';

const page = (name: string, title: string) => ({
  page: name,
  title,
  summary: `About ${title}.`,
  html: `<h1 id="x">${title}</h1><h2 id="step">Step</h2>`,
  markdown: `# ${title}`,
  headings: [{ id: 'step', text: 'Step', depth: 2 }],
});

const data: DocsData = {
  pages: [page('getting-started', 'Getting started'), page('concepts', 'Concepts')],
  nav: [
    {
      heading: 'Start',
      links: [
        { page: 'getting-started', label: 'Getting started' },
        { page: 'concepts', label: 'Concepts' },
      ],
    },
  ],
  index: { guides: [{ page: 'concepts', label: 'Concepts', about: 'the words' }], built: [] },
};

const SITE = 'https://example.test';

describe('home', () => {
  const { head, body } = renderRoute({ route: '/', data, site: SITE });

  it('has one h1 with the vendor-neutral headline', () => {
    expect(body.match(/<h1/g)).toHaveLength(1);
    expect(body.replace(/<[^>]+>/g, '')).toContain(
      'Your backlog, built by coding agents. One sandbox each.',
    );
  });

  it('names no tracker, host or agent vendor in the head or the hero', () => {
    const hero = body.slice(body.indexOf('<h1'), body.indexOf('How a run works'));
    [head, hero].forEach((part) => expect(part).not.toMatch(/GitHub|Claude|Codex|Linear|Jira/));
  });

  it('describes itself as software and sets a canonical', () => {
    expect(head).toContain('"@type":"SoftwareApplication"');
    expect(head).toContain('<link rel="canonical" href="https://example.test/">');
  });

  it('ships a skip link, a labelled appearance group and a search dialog', () => {
    expect(body).toContain('href="#main"');
    expect(body).toContain('role="radiogroup"');
    expect(body).toContain('role="combobox"');
  });

  it('puts a pause button on the hero and on each looping section', () => {
    expect(body.match(/data-pause/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it('keeps design notes out of the page', () => {
    expect(body.replace(/<[^>]+>/g, ' ')).not.toMatch(/motion:/);
  });

  it('draws the sandbox from the canvas, with its outside list', () => {
    expect(body).toContain('allowlist only after setup');
    expect(body).toContain('shell variables, main and other branches');
  });
});

describe('docs page', () => {
  const { head, body } = renderRoute({ route: '/docs/getting-started/', data, site: SITE });

  it('describes itself as an article with a breadcrumb', () => {
    expect(head).toContain('"@type":"TechArticle"');
    expect(head).toContain('"@type":"BreadcrumbList"');
  });

  it('links the next page and marks the current one', () => {
    expect(body).toContain('aria-current="page"');
    expect(body).toContain('rel="next"');
    expect(body).not.toContain('rel="prev"');
  });

  it('lists the page headings in the rail', () => {
    expect(body).toContain('href="#step"');
  });

  it('throws for an unknown page', () => {
    expect(() => renderRoute({ route: '/docs/nope/', data, site: SITE })).toThrow('No page');
  });
});

describe('docs index', () => {
  it('lists the guides in order', () => {
    const { body } = renderRoute({ route: '/docs/', data, site: SITE });
    expect(body).toContain('href="/docs/concepts/"');
  });
});

describe('not found', () => {
  const { head, body } = renderRoute({ route: '/404.html', data, site: SITE });

  it('says so and links home and to the docs', () => {
    expect(body).toContain('Page not found');
    expect(body).toContain('href="/docs/"');
  });

  it('is never indexed', () => {
    expect(head).toContain('<meta name="robots" content="noindex">');
  });
});

describe('indexable', () => {
  it('adds noindex once to a preview build only', () => {
    const preview = renderRoute({ route: '/', data, site: SITE, indexable: false }).head;
    expect(preview.match(/name="robots"/g)).toHaveLength(1);
    expect(renderRoute({ route: '/', data, site: SITE }).head).not.toContain('name="robots"');
  });
});
