# Website

The site lives in `site/`, apart from the CLI: its own `package.json`, its own lockfile, no code shared with `src/`. It builds to static files in `site/dist/`.

## What it holds

- The landing page, at `/`. The hero shows the product as live HTML: a terminal card and a git graph of runs, with no screenshots.
- The docs, at `/docs/`. Every Markdown file in `docs/` becomes a page, so `docs/` stays the one source. Nobody edits a generated page.
- For language models: `/llms.txt` indexes the docs, `/llms-full.txt` holds all the guides in one file, and each page's Markdown is served at `/docs/<page>.md`.
- For search engines: per-page title, description, canonical link, Open Graph and Twitter tags, JSON-LD (`SoftwareApplication` on the home page, `TechArticle` and `BreadcrumbList` on docs), `sitemap.xml` and `robots.txt`.

React renders every page at build time, so each ships full HTML and reads without JavaScript. A few small scripts add what needs a browser: the System, Light and Dark switch, the ⌘K search, copy buttons, the docs sidebar and page markers, and the looping graphs with their pause button. Under `prefers-reduced-motion` every page rests fully visible. The theme is set by a script in the head, so a page never flashes the wrong one.

```mermaid
flowchart LR
    md["docs/*.md<br/>docs/adr/*.md"] --> prep["scripts/prepare"]
    brand["docs/assets/<br/>logo, icons"] --> prep
    prep --> gen["site/.generated/<br/>docs.json"]
    prep --> pub["site/public/<br/>md, search.json, llms, fonts"]
    prep --> shells["page shells"]
    gen --> vite["vite build<br/>React renders each route"]
    shells --> vite
    pub --> vite
    vite --> dist["site/dist/"]
```

`scripts/prepare` runs before every `dev` and `build`. It renders the Markdown, rewrites links between pages, groups the docs for the sidebar, keeps Mermaid diagrams as source for the browser to draw, builds the search index and copies the brand files and fonts into `site/public/`. A link to a page missing from the branch falls back to the same file on GitHub, with a line on stderr.

Every UI string sits in `site/src/strings.ts`, so a second language can be added without touching components.

## Run it

| Script | What it does |
|---|---|
| `pnpm site:dev` | Serves the site with hot reload |
| `pnpm site:build` | Builds `site/dist/` |
| `pnpm site:check` | Typecheck, lint, format check and the site's tests |
| `pnpm site:lighthouse` | Runs Lighthouse CI on the built site, mobile and desktop |

## The Lighthouse gate

CI builds the site and runs Lighthouse on `/` and `/docs/getting-started/`, once on mobile and once on desktop. Any category under 100, whether performance, accessibility, best practices or SEO, fails the build. Run `pnpm site:build` and then `pnpm site:lighthouse` to see the same result locally.

## Deploy it

Nothing deploys the site yet: no host, no domain. To put it online, the owner picks a static host and:

1. Points the host at the repo root, since `site` is a workspace package, with `pnpm install --frozen-lockfile` as the install command, `pnpm site:build` as the build command and `site/dist` as the output folder.
2. Picks the domain and sets `SITE_URL` to it for the build. Canonical links, Open Graph tags, JSON-LD, the sitemap and `llms.txt` all use it, and default to a placeholder.
3. Decides on analytics and a privacy page, if the site needs them. The site sets no cookies and loads nothing from other hosts.
