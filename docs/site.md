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

`scripts/prepare` runs before every `dev` and `build`. It renders the Markdown, rewrites links between pages, keeps Mermaid diagrams as source for the browser to draw, and copies the brand files and fonts into `site/public/`. A link to a page missing from the branch falls back to the same file on GitHub, with a line on stderr.

## Run it

| Script | What it does |
|---|---|
| `npm run site:install` | Installs the site's packages with `npm ci` |
| `npm run site:dev` | Serves the landing page and the docs with hot reload |
| `npm run site:build` | Builds `site/dist/` |
| `npm run site:check` | Typecheck, lint, format check and the site's tests |

## Deploy it

Nothing deploys the site yet: no host, no domain, no CI step. To put it online, the owner picks a static host and:

1. Points the host's root at `site`, with `npm ci` as the install command, `npm run build` as the build command and `dist` as the output folder.
2. Picks the domain, then adds the canonical link to `site/index.html` and the same domain to the Open Graph tags.
3. Decides on analytics and a privacy page, if the site needs them. The site sets no cookies and loads nothing from other hosts.
