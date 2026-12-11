# Build sandwright with sandwright

sandwright watches its own repo. Label an issue, and a run builds it. This page covers the setup and what to expect.

## Set up

Once per machine, after [Getting started](./getting-started.md):

```bash
cd sandwright
sandwright watch add .
sandwright service install
sandwright labels
```

The repo's `.sandwright/config.json` is already there. It sets the checks `pnpm lint`, `pnpm typecheck` and `pnpm test`, installs dependencies with `pnpm install` in setup, and runs two at a time. It asks for [VM mode](./sandbox-vm.md): the dashboard and proxy tests start servers on loopback, which Seatbelt refuses. `sandwright doctor` lists anything left.

## Queue work

Label an issue `agent-ready`. Label what only a person can check `hitl`, such as a change to the sandbox that needs a real macOS or Linux box. The agent reads the issue, so write the acceptance criteria in it.

## What happens next

```mermaid
flowchart LR
  i["issue<br/>agent-ready"] --> r["run in its sandbox"] --> c{"lint, typecheck,<br/>test pass?"}
  c -- no --> r
  c -- yes --> v[reviewer] --> p["PR into main"] --> ci{"ci check"}
  ci -- pass --> m[merged] --> rel["release PR, then publish"]
  m --> site[site redeploys on Vercel]
```

1. The run's checks pass, or the failure goes back to the agent.
2. The reviewer judges the diff against the issue.
3. sandwright opens a PR. `main` takes pull requests only, so the PR merges once the `ci` check passes.
4. A merge starts the [release flow](./ci.md#releases-on-a-push-to-main): a release PR, then the tag and the publish. Every push to `main` also redeploys [the site](./site.md#deploy-it).

A change people notice needs a `changes/<issue>-<section>.md` entry. Say so in the issue.

## What agents can't do here

- **Run the escape tests.** `pnpm test:escape` needs the real sandbox, which a run can't start inside itself. CI runs it on a PR that touches `src/sandbox/` or `src/runners/`. On such a PR, read the diff and run it yourself.
- **Change guarded paths.** `.github/`, `CHANGELOG.md`, `eslint-suppressions.json` and the checks' scripts are held. The run ends as done, unpublished, with a proposal to apply by hand. See [guarded checks](./check-and-merge.md#guarded-checks).

## After merging sandwright changes

The watch runs the code it started with. Pull, rebuild and restart:

```bash
git pull && pnpm install --frozen-lockfile && pnpm dashboard:build
launchctl kickstart -k gui/$(id -u)/dev.sandwright.agent   # macOS
systemctl --user restart sandwright.service                # Linux
```

A restart interrupts active runs. They resume on their own: see [Resume at login](./commands-and-runs.md#resume-at-login).
