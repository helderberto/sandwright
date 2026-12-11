# Commands

Every tool runs through a pnpm script, never `npx` or `pnpm dlx`, so only the versions pinned in `pnpm-lock.yaml` run. Node and pnpm come from `.tool-versions` and `packageManager`: run `asdf install` once, or `corepack enable`. `site/` is a workspace package, so one `pnpm install` covers it too.

sandwright isn't published to npm, so `package.json` is marked `private`. You install it from a clone with `npm link`, as the [README](../README.md#quick-start) shows. pnpm is for developing sandwright: how a user installs it does not change.

## Scripts

| Script | What it does |
|---|---|
| `pnpm start <args>` | Runs the CLI from source, like `sandwright <args>` |
| `pnpm test` | Every test but the escape tests: unit, integration and dashboard |
| `pnpm test:changed` | The tests that the branch's changes against `origin/main` reach. A change to the config or the lockfile runs them all |
| `pnpm test:escape` | The sandbox escape tests: each tries to break out of a real sandbox, and checks it failed and left nothing on the host. It also runs the `*.sandbox.integration.test.ts` files, which run commands and a whole run in sandwright's own sandbox. Needs Bubblewrap on Linux. See [Sandbox escape tests](./sandbox-and-safety.md#sandbox-escape-tests) |
| `pnpm test:escape:vm` | The escape suite against the [VM mode](./sandbox-vm.md) on macOS: the Linux expectations, run through Lima. Needs the VM set up |
| `pnpm test:unit` | Unit tests: no filesystem, git or network |
| `pnpm test:integration` | Integration tests: real files and git, in temp folders. Each test and hook gets 30 seconds, not 5, since spawning processes slows down when parallel runs load the machine. With `SANDWRIGHT_CLAUDE_E2E=1`, it also runs the stop hook under a logged-in `claude -p` |
| `pnpm typecheck` | TypeScript 7, with no output. `scripts/release` is checked on its own, without `noUncheckedIndexedAccess` |
| `pnpm lint` | ESLint, which checks the [conventions](../AGENTS.md) |
| `pnpm lint:workflows` | actionlint on every workflow |
| `pnpm format` | Prettier fixes every file it formats. Markdown is left as written |
| `pnpm format:check` | Prettier reports files it would change |
| `pnpm dashboard:build` | Builds the `sandwright dashboard` page into `web/dist/`. Run it after install and after each pull. Fails when a JS chunk is over 400 kB |
| `pnpm dashboard:dev` | Serves the dashboard page with hot reload. Run `sandwright dashboard` beside it for the API |
| `pnpm docs:settings` | Rewrites the settings table in `docs/configuration.md` from the config schema. A test fails when the table is stale |
| `pnpm docs:screenshots` | Builds the dashboard, serves it on sample runs in a temp folder, and retakes every screenshot in `docs/assets/screenshots/` with Playwright. The clock, time zone and viewport are fixed, so a retake changes only what the UI changed. It installs Playwright's Chromium first, once |
| `pnpm brand:assets` | Renders every logo, favicon, banner and social image in `docs/assets/` from one source in `scripts/brand/`, light and dark, with Playwright's Chromium. See [Brand assets](./assets/README.md) |
| `pnpm site:dev`, `site:build` and `site:check` | Serve, build and check the website in `site/`. See [Website](./site.md) |
| `pnpm hooks:install` | Installs the git hooks below. Run it once per clone |
| `pnpm release:cut` | Moves `changes/` and `[Unreleased]` into a new version in `CHANGELOG.md`. [CI](./ci.md) runs it, not you |

## Git hooks

[lefthook](https://github.com/evilmartians/lefthook) runs these. `allowBuilds` in `pnpm-workspace.yaml` blocks lefthook's install script, so `pnpm install` doesn't install them: `pnpm hooks:install` does.

| Hook | Runs | So that |
|---|---|---|
| `pre-commit` | Prettier formats and ESLint lints the staged files, from `@helderberto/lefthook-config` | Each commit is formatted and linted |
| `pre-push` | typecheck and `pnpm test:changed` | a push takes seconds, and CI runs every test before main gets it |
