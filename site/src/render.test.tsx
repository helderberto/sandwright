import { landingMarkup } from './render';

describe('landingMarkup', () => {
  const html = landingMarkup();

  it('opens with one h1 that names what sandwright is', () => {
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('Your backlog, built by coding agents. One sandbox each.');
  });

  it('keeps the hero and footer free of vendor names', () => {
    const hero = html.slice(html.indexOf('<h1'), html.indexOf('hero__art'));
    const footer = html.slice(html.indexOf('footer__lede'));
    [hero, footer.slice(0, 300)].forEach((part) =>
      expect(part).not.toMatch(/GitHub|Claude|Codex|Linear|Jira/),
    );
  });

  it('has every section the nav and the footer link to', () => {
    const ids = ['how', 'sandbox', 'dashboard', 'review', 'setup', 'install', 'contact'];
    ids.forEach((id) => expect(html).toContain(`id="${id}"`));
  });

  it('deals the two moments on their sections', () => {
    expect(html).toContain('data-moment="letters-assemble"');
    expect(html).toContain('data-moment="iris-opens"');
  });

  it('leaves no placeholder in the page', () => {
    expect(html).not.toMatch(/\[[A-Za-z ]+\]/);
  });

  it('links to the generated docs', () => {
    expect(html).toContain('href="/docs/"');
  });
});
