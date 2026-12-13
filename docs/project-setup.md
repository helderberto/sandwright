# Set up a project

A run starts from a fresh git worktree, in a sandbox that can't see your home folder. Whatever the project needs to install, build and test must reach it through `.sandwright/config.json`.

These recipes come from running sandwright on a pnpm monorepo.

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

## Stacks

`sandwright init` looks for marker files and proposes `setup` and `checks` for each stack it finds. A repo with several stacks gets all of them. A Makefile, or a `justfile`, with `typecheck`, `lint` or `test` targets wins the checks. Each stack also places its caches inside the run's box home, so no tool writes to a host folder the sandbox keeps read-only, and `sandwright doctor` names a toolchain that's missing, with how to install it.

| Stack | Found by | Setup | Checks | Caches in the box |
|---|---|---|---|---|
| Node | `package.json` | none: copy `node_modules` | your `typecheck` and `test` scripts | |
| Bun | `bun.lock`, `bun.lockb` | | the Node scripts, run with `bun` | `BUN_INSTALL_CACHE_DIR` |
| Deno | `deno.json`, `deno.jsonc` | | `deno test` | `DENO_DIR` |
| Go | `go.mod` | `go mod download` | `go vet ./...`, `go test ./...` | `GOPATH`, `GOFLAGS=-modcacherw` |
| Rust | `Cargo.toml` | `cargo fetch` | `cargo test` | `CARGO_HOME` |
| Python with uv | `uv.lock` | `uv sync` | `uv run pytest` | `UV_CACHE_DIR`, `PIP_CACHE_DIR` |
| Python with Poetry | `poetry.lock` | `poetry install` | `poetry run pytest` | `POETRY_CACHE_DIR`, `PIP_CACHE_DIR` |
| Python with pip | `requirements.txt` | a `.venv`, then `pip install -r requirements.txt` | `.venv/bin/python -m pytest` | `PIP_CACHE_DIR` |
| Ruby | `Gemfile` | `bundle install` | `bundle exec rake test` | `BUNDLE_PATH`, `GEM_HOME`, `BUNDLE_USER_HOME` |
| Gradle (Java, Kotlin) | `build.gradle`, `build.gradle.kts` | | `./gradlew test`, or `gradle test` | `GRADLE_USER_HOME` |
| Maven | `pom.xml` | | `mvn -B test` | `MAVEN_USER_HOME` |
| PHP | `composer.json` | `composer install` | `composer test` | `COMPOSER_HOME` |
| .NET | `*.sln`, `*.csproj`, `*.fsproj` | `dotnet restore` | `dotnet test` | `NUGET_PACKAGES`, `DOTNET_CLI_HOME` |
| Elixir | `mix.exs` | `mix local.hex`, `mix deps.get` | `mix test` | `MIX_HOME`, `HEX_HOME` |

Gradle runs without a daemon, in its own process, since a daemon listens on a loopback port and Seatbelt refuses that on macOS. For the same reason, on macOS tests that start TCP servers, such as Gradle's test workers or a project's server integration tests, need the Linux server or the [VM mode](./sandbox-vm.md), where the toolchain comes from the VM's image, not from your Mac.

Setup runs through the proxy, so a package registry must be on `network.allow`. The `setup` and `checks` in `.sandwright/config.json` replace what init proposes, as always.

### Version managers

The sandbox reads the install folders of asdf, mise, rustup, nvm, pyenv, rbenv and uv's managed Pythons, read-only, when they exist on the host and the repo uses a stack that lists them. It points each manager at its root, since the box's home is empty. Nothing they write lands outside the box: a manager that tries to install a version into its folder is refused, so install the versions you need before a run.

The sandbox also finds each program a stack `requires` the way a shell does, on your `PATH`, and follows its link to the install folder. A runner image that links `/usr/bin/go` into `/opt/hostedtoolcache` works for that reason. The folder is mounted read-only, unless it lies in the system folders, is the home, would hold the home's secrets or holds a `.git`. Then only the folder of the program itself is mounted.

Managers installed as a git clone (nvm, pyenv, rbenv, asdf) hold a `.git`, which no mount may expose. The sandbox mounts only their working subfolders, such as `~/.pyenv/versions` and `~/.pyenv/shims`, never the root. Credentials never come with them: `~/.cargo` is not mounted, only `~/.cargo/bin`.

### Add your own stack

A stack is data, in the same shape the built-in ones have. Add one under `stacks` in `~/.config/sandwright/config.json`, or in `.sandwright/config.json` for one repo. A stack with a built-in's name replaces it, and the project file wins over the machine file by name. Zig, for example:

```json
{
  "stacks": [
    {
      "name": "zig",
      "markers": ["build.zig"],
      "setup": ["zig build --fetch"],
      "checks": ["zig build test"],
      "cache": { "ZIG_GLOBAL_CACHE_DIR": ".cache/zig", "ZIG_LOCAL_CACHE_DIR": ".cache/zig-local" },
      "toolchainPaths": ["~/.local/share/zigup"],
      "requires": ["zig"],
      "installHint": "brew install zig"
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `name` | Unique within a file. |
| `markers` | File names or globs, such as `build.zig` or `*.csproj`, matched against the name of every file in the repo, four folders deep. |
| `setup`, `checks` | The commands `sandwright init` proposes. |
| `cache` | Env vars set to a folder in the box home. Values are relative to it: an absolute path or `..` is refused. |
| `env` | Env vars set to the value as written, such as a flag. |
| `toolchainPaths` | Host folders the sandbox reads and never writes, as `~/folder` or an absolute path. Only a stack the repo uses gets its folders mounted. List subfolders, not a root that holds a `.git`. A `*` in the last name matches the folders the host has, as `/etc/java-*` does for each JDK's config. The home, and folders that are or hold `~/.ssh`, `~/.aws`, `~/.config/gh` and other secrets, are refused. |
| `toolchainEnv` | Env vars that point a version manager at its root, which must be one of the `toolchainPaths` or hold one, as `{ "ZIGUP_ROOT": "~/.local/share/zigup" }`. The root itself is not mounted. |
| `requires`, `installHint` | The programs `sandwright doctor` looks for when the repo has this stack, and what it tells you to run when one is missing. |

The built-in stacks also carry a `rerun`, which reruns failed test files serially. A stack in your config can't set it: it's refused as an unknown key.

The machine file is the ceiling for what reaches the host. A project may only list `toolchainPaths` that the built-in stacks or the machine file already list, and `sandwright doctor` warns about the rest, which are left out. Caches and env are safe in a project file, as they only name folders in the box.

Check it with `sandwright init` in a repo of that stack, then `sandwright doctor`.

## Services on your machine

The sandbox has no route to your `localhost`: a run reaches only the proxy and its allowed hosts. Tests that need a database or mail server must start their own inside the run, or use an in-process one.

Runs share the machine's ports too, with each other and with your own dev server. A test that binds a fixed port or resets a shared database clashes when two run at once. Give each run its own with the env sandwright sets, below.

### One database and port range per run

Every run gets a slot, the lowest number no running run holds, counted across the machine. With `maxAgents` set, slots run from 0 to `maxAgents` - 1. A slot frees when its run ends, however it ends, and a later run may take it. The run's env, in the sandbox and in `beforeRun` and `afterRun`, holds:

| Variable | Value |
|---|---|
| `SANDWRIGHT_RUN_ID` | the run's id |
| `SANDWRIGHT_SLOT` | its slot, such as `2` |
| `SANDWRIGHT_PORT_BASE` | the first of 100 ports for that slot: `20000` + 100 × slot |

Ranges never overlap, so slot 0 owns 20000 to 20099 and slot 1 owns 20100 to 20199. Nothing checks that those ports are free on your machine.

`beforeRun` and `afterRun` are commands run on the host, in the repo, in order. `beforeRun` runs before the agent starts. `afterRun` runs once the run ends, whether it passed, failed or was stopped, and also when `beforeRun` fails. A failing `afterRun` only prints a warning. `setup` is different: it runs inside the sandbox.

A port taken from the slot can't be listed in `sandbox.hostPorts`, which is a fixed list, so the sandbox can't reach a host service on it. A fixed service, such as Postgres, can: see below.

### Local services, such as Postgres

A run's sandbox can't reach the host's loopback, so a service that `beforeRun` starts on the host is out of reach, unless its port is open. Start the service once on the host, allow its port in the machine file, list it in the project file, and give each run its own database. In `~/.config/sandwright/config.json`:

```json
{ "sandbox": { "hostPorts": [5432] } }
```

In `.sandwright/config.json`:

```json
{
  "sandbox": { "hostPorts": [5432] },
  "beforeRun": ["createdb \"app_test_$SANDWRIGHT_SLOT\""],
  "afterRun": ["dropdb --if-exists \"app_test_$SANDWRIGHT_SLOT\""],
  "setup": [
    "printf 'DATABASE_URL=postgres://localhost:5432/app_test_%s\\n' \"$SANDWRIGHT_SLOT\" > .env"
  ]
}
```

- Postgres runs on the host, on `127.0.0.1:5432`, before any run. sandwright doesn't start it. `beforeRun` and `afterRun` run on the host, so `createdb` and `dropdb` reach it directly.
- A port opens only when both files list it, so a cloned repo can't open one alone. Without the machine entry, the run logs the port and the fix, and `sandwright doctor` warns.
- Inside the run, `127.0.0.1:5432` leads to that same Postgres. Only `5432` does: every other host port stays refused. With nothing listening, the connection simply fails.
- `SANDWRIGHT_SLOT` picks the database, so two runs never share data. `setup` writes the URL into the worktree's `.env`, which your test runner reads. A schema needs your migrations in `setup`, against that URL.
- The service is shared and outside the walls, so the agent can reach every database on it, not only its own. Use a role that owns the test databases and nothing else, and keep real data off that server.

## Tests that need host access

Inside a run, the sandbox blocks some host access, such as `ps` under Seatbelt. A test that needs it fails in every run, however correct the agent's work is. sandwright sets `SANDWRIGHT_SANDBOX=1` in every run's sandbox, so skip only those tests there, and keep CI running them:

```ts
it.skipIf(process.env.SANDWRIGHT_SANDBOX === '1')('reads the process table', () => {
  // …
});
```

## Temp folders on macOS

Nothing to set. macOS caps socket paths at 104 characters, so sandwright gives each sandbox a short private temp folder.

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

Previous: [Configuration](./configuration.md) · Next: [Moving from Sandcastle](./with-sandcastle.md)
