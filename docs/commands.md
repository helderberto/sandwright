# Commands

Every tool runs through an npm script, never `npx`, so only the versions pinned in `package-lock.json` run. Node comes from `.tool-versions`: run `asdf install` once.

## Scripts

| Script | What it does |
|---|---|
| `npm start -- <args>` | Runs the CLI from source, like `sandwright <args>` |
| `npm test` | Every test, unit and integration |
| `npm run test:unit` | Unit tests: no filesystem, git or network |
| `npm run test:integration` | Integration tests: real files and git, in temp folders |
| `npm run typecheck` | TypeScript, with no output |
| `npm run lint` | ESLint, which also checks Prettier's formatting and the [conventions](../AGENTS.md) |
| `npm run format` | Prettier fixes every file it formats. Markdown is left as written |
| `npm run format:check` | Prettier reports files it would change |
| `npm run hooks:install` | Installs the git hooks below. Run it once per clone |
| `npm run release:cut` | Moves `[Unreleased]` in `CHANGELOG.md` to a new version. [CI](./ci.md) runs it, not you |
| `npm run sandcastle` | Runs the Sandcastle scaffold in `.sandcastle/` |

## Git hooks

[lefthook](https://github.com/evilmartians/lefthook) runs these. `.npmrc` skips install scripts, so `npm install` doesn't install them: `npm run hooks:install` does.

| Hook | Runs | So that |
|---|---|---|
| `pre-commit` | `lint-staged`: ESLint and Prettier fix the staged files | Each commit is linted and formatted |
| `commit-msg` | commitlint | Each message is a [conventional commit](https://www.conventionalcommits.org) |
| `pre-push` | typecheck and every test | main never gets a broken build |
