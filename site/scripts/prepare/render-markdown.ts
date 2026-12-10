import { Marked, type Tokens } from 'marked';

import { rewriteLink } from './rewrite-link.ts';
import { uniqueSlugs } from './slug.ts';

export interface HeadingRef {
  readonly id: string;
  readonly text: string;
  readonly depth: number;
}

export interface RenderedPage {
  readonly html: string;
  readonly title: string;
  readonly summary: string;
  readonly headings: readonly HeadingRef[];
}

const CALLOUT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/;
const COPY_BUTTON =
  '<button type="button" class="copy" data-copy aria-label="Copy code"><span class="copy__a">Copy</span><span class="copy__b" aria-hidden="true">Copied</span></button>';

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const isHeading = (token: { readonly type: string }): token is Tokens.Heading =>
  token.type === 'heading';

export const renderMarkdown = (source: string, from: string): RenderedPage => {
  const marked = new Marked();
  const tokens = marked.lexer(source);
  const headings = tokens.filter(isHeading);
  const slugs = uniqueSlugs(headings.map((heading) => heading.text));
  const slugOf = new Map(headings.map((heading, index) => [heading, slugs[index]]));

  marked.use({
    renderer: {
      heading(token) {
        const body = this.parser.parseInline(token.tokens);
        const id = slugOf.get(token);
        return `<h${token.depth} id="${id}">${body}</h${token.depth}>\n`;
      },
      code({ text, lang }) {
        if (lang === 'mermaid') {
          return `<pre class="mermaid">${escapeHtml(text)}</pre>\n`;
        }
        const code = `<pre><code class="language-${lang ?? 'text'}">${escapeHtml(text)}</code></pre>`;
        return `<div class="code-block" data-lang="${lang ?? 'text'}">${COPY_BUTTON}${code}</div>\n`;
      },
      blockquote({ tokens: inner }) {
        const body = this.parser.parse(inner);
        const kind = CALLOUT.exec(inner[0]?.raw ?? '')?.[1]?.toLowerCase();
        if (kind === undefined) {
          return `<blockquote>${body}</blockquote>\n`;
        }
        const clean = body.replace(/\[!\w+\]\s*(<br>)?/i, '');
        return `<aside class="callout" data-kind="${kind}" role="note"><p class="callout__title">${kind}</p>${clean}</aside>\n`;
      },
      link({ href, tokens: inline }) {
        return `<a href="${escapeHtml(rewriteLink(href, from))}">${this.parser.parseInline(inline)}</a>`;
      },
      image({ href, text }) {
        return `<img src="${escapeHtml(rewriteLink(href, from))}" alt="${escapeHtml(text)}" loading="lazy">`;
      },
      table(token) {
        const head = token.header.map((cell) => `<th>${this.parser.parseInline(cell.tokens)}</th>`);
        const rows = token.rows.map(
          (row) =>
            `<tr>${row.map((cell) => `<td>${this.parser.parseInline(cell.tokens)}</td>`).join('')}</tr>`,
        );
        return `<div class="table-wrap"><table><thead><tr>${head.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>\n`;
      },
    },
  });

  const firstParagraph = tokens.find((token) => token.type === 'paragraph');
  return {
    html: marked.parser(tokens),
    headings: headings
      .filter((heading) => heading.depth > 1)
      .map((heading) => ({
        id: slugOf.get(heading) ?? '',
        text: heading.text.replace(/[`*_]/g, ''),
        depth: heading.depth,
      })),
    title: headings.find((heading) => heading.depth === 1)?.text ?? from,
    summary:
      firstParagraph?.raw
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[`*_]/g, '')
        .trim() ?? '',
  };
};
