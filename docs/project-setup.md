# Set up a project

A run starts from a fresh git worktree, in a sandbox that can't see your home folder. Whatever the project needs to install, build and test must reach it through `.sandwright/config.json`.

These recipes come from running Sandcastle on a pnpm monorepo.

Start with `sandwright init`, which creates the file and an example brief.

## Dependencies the sandbox can't install

Seatbelt hides your home folder, and with it pnpm's store, so `pnpm install` fails in the sandbox. Copy the installed `node_modules` in instead, one per workspace package:

```json
{
  "copyToWorktree": ["node_modules", "apps/api/node_modules", "apps/web/node_modules"],
  "env": { "pnpm_config_verify_deps_before_run": "false" }
}
```

The env variable stops pnpm from running an install before every script, which would fail without the store. Agents can't add dependencies this way: leave tickets that need one to a person.

## Checks a run must pass

sandwright runs checks in the run's sandbox when the agent says it's done, and sends any failure back to the agent. Without config, they're the `typecheck` and `test` scripts in `package.json`, run with pnpm here, since the repo has `pnpm-lock.yaml`. To add lint, or run something else, list them:

```json
{ "checks": ["pnpm lint", "pnpm typecheck", "pnpm test"] }
```

Keep them fast and offline-safe, since they can run several times a run. Only runs that pass them merge. `"checks": []` turns them off, and then a run merges as soon as the agent says it's done. See [Check and merge](./check-and-merge.md).

## Files kept out of git

A worktree holds only what git tracks, so `.env` is missing. Make one from a committed template in `setup`:

```json
{ "setup": ["cp .env.example .env"] }
```

Never copy your real `.env` in. sandwright refuses an env file in `copyToWorktree`, a folder holding one, and a symlink that leads outside the repo, since the agent could read and send what they hold.

## Node and other tools

The agent uses the tools on your `PATH` when you start sandwright, read-only. Which Node it gets depends on how you installed it:

| Installed with | The sandbox gets |
|---|---|
| Homebrew, or a system install | that Node |
| nvm | the version active in your shell: run `nvm use` in the project first |
| asdf | the version the project's `.tool-versions` pins, since sandwright passes asdf's installs in |

Check with `node --version` in the project before a run. With nvm, that's the version the agent will use.

## Services on your machine

Seatbelt shares your network, `localhost` included, so tests reach the databases and mail servers you run. Start them before the batch, for example with `docker compose up -d`.

Runs share them too, with each other and with your own dev server. A test that binds a fixed port or resets a shared database clashes when two run at once. Run those tests with `--parallel 1` and your dev server stopped, or leave them to CI.

## Tests that need host access

Inside a run, the sandbox blocks some host access, such as `ps` under Seatbelt. A test that needs it fails in every run, however correct the agent's work is. sandwright sets `SANDWRIGHT_SANDBOX=1` in every run's sandbox, so skip only those tests there, and keep CI running them:

```ts
it.skipIf(process.env.SANDWRIGHT_SANDBOX === '1')('reads the process table', () => {
  // …
});
```

## Temp folders on macOS

Nothing to set. macOS caps socket paths at 104 characters, and Seatbelt's default temp folder pushes tools like tsx past it, so sandwright puts each sandbox's temp folder under `/private/tmp`.

## GitHub issues

`sandwright run --issues` reads issues and opens pull requests with your `gh` login, on your machine. Check it with `gh auth status`. The agent needs no GitHub token.

The built-in prompt tells the agent to follow the repo's own `AGENTS.md` or `CLAUDE.md`. To write your own prompt, see [GitHub issues](./tasks.md#github-issues).

## A pnpm monorepo, in full

```json
{
  "setup": ["cp .env.example .env"],
  "checks": ["pnpm lint", "pnpm typecheck", "pnpm test"],
  "copyToWorktree": [
    "node_modules",
    "apps/api/node_modules",
    "apps/web/node_modules",
    "packages/contract/node_modules"
  ],
  "env": { "pnpm_config_verify_deps_before_run": "false" },
  "defaults": { "parallel": 3 }
}
```

---

Previous: [Configuration](./configuration.md) · Next: [Use sandwright with Sandcastle](./with-sandcastle.md)
