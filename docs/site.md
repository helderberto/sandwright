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

The site deploys to Vercel as static files. `vercel.json` at the repo root holds the build and the headers.

1. In Vercel, choose Add New, Project, and import the GitHub repo.
2. Leave Root Directory at the repo root, since `site` is a workspace package and the root lockfile drives the install. The framework preset stays Other. `vercel.json` sets the rest: install with pnpm filtered to the site, build with `pnpm site:build`, serve `site/dist`.
3. Set Node.js Version to 24.x in Settings, General. Vercel doesn't read `.tool-versions`; the root `engines` range only asks for 24.14 or newer.
4. Deploy. No env var is needed: the build takes the site URL from Vercel.

The production site is https://sandwright-factory.vercel.app, from the Vercel project that imports this repo. Every push to `main` redeploys it, and each pull request from a human branch gets a preview. See [Which builds run](#which-builds-run).

### Which builds run

Vercel rate-limits deployments, so these `vercel.json` rules keep builds to the ones that matter:

- `git.deploymentEnabled` turns off `sandwright/**`, `build/**` and `worktree-*`. Agent and work branches get no deployment. `main` and human branches deploy.
- `ignoreCommand` skips the build unless `site`, `docs` or `vercel.json` changed. It diffs against `VERCEL_GIT_PREVIOUS_SHA`, the last successful deploy of that branch, and falls back to `HEAD^` on a branch's first deploy. If the clone lacks that commit, `git` fails and the build runs.

CI still builds the site and runs Lighthouse on every pull request, with or without a preview.

### The site URL

Canonical links, Open Graph tags, JSON-LD, the sitemap, `robots.txt` and `llms.txt` all use one URL. The build picks it in this order:

1. `SITE_URL`, if set.
2. On a production build, `VERCEL_PROJECT_PRODUCTION_URL`, which Vercel sets to the production domain: the `*.vercel.app` one at first, then the custom domain once you add it.
3. On a preview, `VERCEL_URL`.
4. Elsewhere, the placeholder `https://sandwright.dev`.

A production build fails when neither `SITE_URL` nor `VERCEL_PROJECT_PRODUCTION_URL` is set, or when `SITE_URL` is still the placeholder.

### Adding a domain

Add it in Settings, Domains, and make it the production domain. Vercel then points `VERCEL_PROJECT_PRODUCTION_URL` at it, so the next production build uses it with no env var. Set `SITE_URL` only to override that, such as when a redirecting domain should stay out of the canonical links. Redeploy so the build picks the domain up: in Vercel, open Deployments, then Redeploy on the latest production deployment. Until then the canonical links, sitemap and `llms.txt` still name the old URL.

### Headers

| Rule | Value |
|---|---|
| URLs | `cleanUrls` and `trailingSlash`, so `/docs/concepts/` is canonical, as the build writes it |
| 404 | `404.html`, built from the same layout and marked `noindex` |
| Content types | `.md` as `text/markdown`, `llms.txt` and `llms-full.txt` as `text/plain` |
| Cache | `/_site/*` hashed assets for a year, `immutable`; fonts and brand files for a week; HTML revalidated on every load |
| Security | CSP, HSTS, `nosniff`, a strict `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY` |

The CSP allows only the site's own origin. The inline theme script in the head runs by hash, so `script-src` has no `unsafe-inline`. `style-src` keeps it, because Mermaid sets inline styles on its diagrams. If the theme script changes, update the hash in `vercel.json`: `site/vercel-config.test.ts` fails until you do.

### Previews

Previews are not indexed. Vercel adds `X-Robots-Tag: noindex` to preview deployments itself. The build adds a `noindex` meta tag and a `Disallow: /` robots file on top. Production, on `*.vercel.app` or a custom domain, is indexed.

Analytics and a privacy page are still open, if the site needs them. It sets no cookies and loads nothing from other hosts.
