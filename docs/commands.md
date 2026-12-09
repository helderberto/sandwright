# Commands

Every tool runs through an npm script, never `npx`, so only the versions pinned in `package-lock.json` run. Node comes from `.tool-versions`: run `asdf install` once.

sandwright isn't published to npm, so `package.json` is marked `private`. You install it from a clone with `npm link`, as the [README](../README.md#quick-start) shows.

## Scripts

| Script | What it does |
|---|---|
| `npm start -- <args>` | Runs the CLI from source, like `sandwright <args>` |
| `npm test` | Every test but the escape tests: unit, integration and dashboard |
| `npm run test:escape` | The sandbox escape tests: each tries to break out of a real sandbox, and checks it failed and left nothing on the host. It also runs the `*.sandbox.integration.test.ts` files, which run commands and a whole run in sandwright's own sandbox. Needs Bubblewrap on Linux. See [Sandbox escape tests](./sandbox-and-safety.md#sandbox-escape-tests) |
| `npm run test:unit` | Unit tests: no filesystem, git or network |
| `npm run test:integration` | Integration tests: real files and git, in temp folders. Each test and hook gets 30 seconds, not 5, since spawning processes slows down when parallel runs load the machine. With `SANDWRIGHT_CLAUDE_E2E=1`, it also runs the stop hook under a logged-in `claude -p` |
| `npm run typecheck` | TypeScript 7, with no output. `scripts/release` is checked on its own, without `noUncheckedIndexedAccess` |
| `npm run lint` | ESLint, which checks the [conventions](../AGENTS.md) |
| `npm run format` | Prettier fixes every file it formats. Markdown is left as written |
| `npm run format:check` | Prettier reports files it would change |
| `npm run dashboard:build` | Builds the `sandwright dashboard` page into `web/dist/`. Run it after install and after each pull. Fails when a JS chunk is over 400 kB |
| `npm run dashboard:dev` | Serves the dashboard page with hot reload. Run `sandwright dashboard` beside it for the API |
| `npm run docs:settings` | Rewrites the settings table in `docs/configuration.md` from the config schema. A test fails when the table is stale |
| `npm run docs:screenshots` | Builds the dashboard, serves it on sample runs in a temp folder, and retakes every screenshot in `docs/assets/screenshots/` with Playwright. The clock, time zone and viewport are fixed, so a retake changes only what the UI changed. It installs Playwright's Chromium first, once |
| `npm run site:install`, `site:dev`, `site:build` and `site:check` | Install, serve, build and check the website in `site/`. See [Website](./site.md) |
| `npm run hooks:install` | Installs the git hooks below. Run it once per clone |
| `npm run release:cut` | Moves `changes/` and `[Unreleased]` into a new version in `CHANGELOG.md`. [CI](./ci.md) runs it, not you |

## Git hooks

[lefthook](https://github.com/evilmartians/lefthook) runs these. `.npmrc` skips install scripts, so `npm install` doesn't install them: `npm run hooks:install` does.

| Hook | Runs | So that |
|---|---|---|
| `pre-commit` | Prettier formats and ESLint lints the staged files, from `@helderberto/lefthook-config` | Each commit is formatted and linted |
| `pre-push` | typecheck and every test | main never gets a broken build |
