import { renderMarkdown } from './render-markdown.ts';

describe('renderMarkdown', () => {
  it('gives headings anchors and finds the title', () => {
    const page = renderMarkdown('# Dashboard\n\nIntro.\n\n## On your phone\n', 'dashboard.md');
    expect(page.title).toBe('Dashboard');
    expect(page.html).toContain('<h2 id="on-your-phone">On your phone</h2>');
  });

  it('keeps mermaid source for the browser to draw', () => {
    const page = renderMarkdown('# T\n\n```mermaid\nflowchart LR\n a --> b\n```\n', 't.md');
    expect(page.html).toContain('<pre class="mermaid">flowchart LR\n a --&gt; b</pre>');
  });

  it('rewrites links to site paths', () => {
    const page = renderMarkdown('# T\n\nSee [tasks](./tasks.md#labels).\n', 'index.md');
    expect(page.html).toContain('<a href="/docs/tasks/#labels">tasks</a>');
  });

  it('wraps tables so they scroll on a phone', () => {
    const page = renderMarkdown('# T\n\n| a | b |\n|---|---|\n| 1 | 2 |\n', 'index.md');
    expect(page.html).toContain('<div class="table-wrap"><table>');
  });

  it('summarises with the first paragraph as plain text', () => {
    const page = renderMarkdown('# T\n\nUse `run` and [more](./x.md).\n', 'index.md');
    expect(page.summary).toBe('Use run and more.');
  });
});

describe('renderMarkdown callouts and code', () => {
  it('turns a GitHub alert into a labelled callout', () => {
    const page = renderMarkdown('# T\n\n> [!WARNING]\n> No way to turn it off.\n', 't.md');
    expect(page.html).toContain('<aside class="callout" data-kind="warning" role="note">');
    expect(page.html).toContain('No way to turn it off.');
    expect(page.html).not.toContain('[!WARNING]');
  });

  it('puts a copy button on every code block', () => {
    const page = renderMarkdown('# T\n\n```bash\nsandwright doctor\n```\n', 't.md');
    expect(page.html).toContain('class="code-block" data-lang="bash"');
    expect(page.html).toContain('data-copy');
  });

  it('lists the h2 and h3 headings for the page rail', () => {
    const page = renderMarkdown('# T\n\n## One\n\n### Two\n', 't.md');
    expect(page.headings).toEqual([
      { id: 'one', text: 'One', depth: 2 },
      { id: 'two', text: 'Two', depth: 3 },
    ]);
  });
});
