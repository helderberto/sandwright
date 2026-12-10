# Website

The site lives in `site/`, apart from the CLI: its own `package.json`, its own lockfile, no code shared with `src/`. It builds to static files in `site/dist/`.

## What it holds

- The landing page, at `/`. React renders it to markup at build time, and a layout and motion kit in `site/public/assets/` draws the layout, motion and the two scroll moments. The CLI and dashboard on the page are HTML, not screenshots.
- The docs, at `/docs/`. Every Markdown file in `docs/` becomes a page, so `docs/` stays the one source. Nobody edits a generated page.

```mermaid
flowchart LR
    md["docs/*.md<br/>docs/adr/*.md"] --> prep["scripts/prepare"]
    brand["docs/assets/<br/>logo, icons"] --> prep
    prep --> pub["site/public/<br/>docs, brand, fonts"]
    pub --> vite["vite build"]
    page["src/landing"] --> vite
    vite --> dist["site/dist/"]
```

`scripts/prepare` runs before every `dev` and `build`. It renders the Markdown, rewrites links between pages, keeps Mermaid diagrams as source for the browser to draw, and copies the brand files and fonts into `site/public/`. It also writes `robots.txt`, `sitemap.xml` and `llms.txt`, a Markdown index of the docs for language models. A link to a page missing from the branch falls back to the same file on GitHub, with a line on stderr.

## Run it

| Script | What it does |
|---|---|
| `pnpm site:dev` | Serves the landing page and the docs with hot reload |
| `pnpm site:build` | Builds `site/dist/` |
| `pnpm site:check` | Typecheck, lint, format check and the site's tests |

## Deploy it

Nothing deploys the site yet: no host, no domain, no CI step. To put it online, the owner picks a static host and:

1. Points the host at the repo root, since `site` is a workspace package, with `pnpm install --frozen-lockfile` as the install command, `pnpm site:build` as the build command and `site/dist` as the output folder.
2. Picks the domain, sets `SITE_URL` to it for the build (the sitemap and `llms.txt` use it, and default to a placeholder), then adds the canonical link to `site/index.html` and the same domain to the Open Graph tags.
3. Decides on analytics and a privacy page, if the site needs them. The site sets no cookies and loads nothing from other hosts.
