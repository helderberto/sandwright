# CI and releases

Every pull request is checked, and every push to main can cut a release. Both workflows live in `.github/workflows/`.

## Checks on a pull request

`ci.yml` installs with `pnpm install --frozen-lockfile`, pnpm coming from `packageManager` in `package.json`. A `static` job runs typecheck, lint and the Prettier check, then builds the dashboard page, so a broken build fails the pull request instead of the release. None of them depends on the platform, so it runs once, on `ubuntu-latest`.

The `test` jobs run every test, three times. `ubuntu-latest` runs two Node versions: `24.14`, the floor in `engines`, and the version `.tool-versions` pins, the same as on your machine. `macos-latest`, the main platform, runs only the `.tool-versions` one: the account has few macOS runners, and a batch of pull requests used to queue more macOS jobs than they could take. Each job has `timeout-minutes`, so a hung test ends in minutes, not hours.

A pull request that changes only `docs/**`, `changes/**` or Markdown files at the repo root skips the checks. A first `changes` job diffs the pull request against its base, and the `static` and `test` jobs run only when it finds another file. A push to main always runs them. The last job, `ci`, runs either way and passes when the checks passed or were skipped, so require `ci` in branch protection, not the jobs of the matrix: a skipped matrix job reports no check, and a required check that never reports leaves the pull request waiting.

A job cancelled before it ran a step waited for a runner and never got one, often on macOS. When `sandwright run --pr` picks up the pull request, it reruns such a job once instead of handing it to the agent as a failure. See [Pick up an open pull request](./tasks.md#pick-up-an-open-pull-request).

One failing run doesn't cancel the others, so you see every platform that breaks. The `test` jobs start no real sandbox: tests that mention Bubblewrap or Seatbelt only pass the name around. `pnpm test` skips the escape tests, which do start one.

## Escape tests

The `escape` job runs `pnpm test:escape` on `ubuntu-latest` and `macos-latest`. That project holds every test that starts a real sandbox: the escape tests, and the `*.sandbox.integration.test.ts` files that run a command or a whole run in sandwright's own sandbox, on Linux and macOS. It runs when a pull request changes `src/sandbox/` or `src/runners/`, and on every push to main, so the check before a merge is the check before a release. The `changes` job sets a `sandbox` output for that, and `ci` counts a skipped `escape` job as a pass. The Linux job installs Bubblewrap with `apt-get install -y bubblewrap`; macOS has Seatbelt built in. See [Sandbox escape tests](./sandbox-and-safety.md#sandbox-escape-tests).

## Releases on a push to main

Each change adds its changelog entry as a fragment: a file of its own, `changes/<issue or branch>-<section>.md`, such as `changes/41-fixed.md`, holding the entry's text. Runs of one batch each add their own file, so merging one doesn't conflict with the rest, as edits to `CHANGELOG.md` would.

`release.yml` runs the same checks, all three, then releases the fragments together with any entries already under `[Unreleased]` in `CHANGELOG.md`. The release step checks out the latest main, not the commit that started the run: merges keep landing while the checks run, and a release commit on an older main couldn't be pushed. Only one release runs at a time, and a waiting run gives way to a newer one, which releases everything listed. The release commit writes them into `CHANGELOG.md` and deletes the fragments:

```mermaid
flowchart LR
    push[push to main] --> ci[checks]
    ci --> cut["release:cut"]
    cut -- "no fragment, [Unreleased] empty" --> stop[no release]
    cut -- entries --> commit["commit chore(release): vX.Y.Z"]
    commit --> tag[tag vX.Y.Z] --> gh[GitHub Release]
```

The sections of the fragments and of `[Unreleased]` pick the [SemVer](https://semver.org/spec/v2.0.0.html) bump:

| Section | Bump | Before 1.0.0 |
|---|---|---|
| `Removed` | major | minor |
| `Added`, `Changed`, `Deprecated` | minor | minor |
| `Fixed`, `Security` | patch | patch |

The release commit is pushed with the workflow's own token, which starts no new run, so a release can't trigger another. After a release, pull before you commit again.

## Sandbox on hosted runners

`sandbox-spike.yml` probes whether GitHub's hosted runners run the sandbox primitives the escape tests need. It never fails on a probe: each prints a `PASS` or `FAIL` line, so one run reports every result. It runs on demand and on a pull request that changes the workflow:

```bash
gh workflow run sandbox-spike.yml
```

| Runner | Probe | Checks |
|---|---|---|
| `ubuntu-latest` | `bwrap-unshare-all` | `bwrap --unshare-all --die-with-parent --ro-bind / / true` works without root. Recent Ubuntu restricts unprivileged user namespaces through AppArmor. |
| `ubuntu-latest` | `bwrap-unshare-all` after the workaround | The same, after `sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0`. The two probes show whether that setup step is needed. |
| `ubuntu-latest` | `bwrap-netns-unix-socket` | A sandbox with `--unshare-net` reaches a host unix socket bind-mounted into it, as the proxy needs. |
| `ubuntu-latest` | `systemd-run-user-scope` | `systemd-run --user --scope -p MemoryMax=64M true` works, so a user session exists for cgroup limits. |
| `macos-latest` | `sandbox-exec-allow-default` | `sandbox-exec` runs `/usr/bin/true` under `(allow default)`. |
| `macos-latest` | `sandbox-exec-deny-default` | A `(deny default)` profile that allows reads and exec of `/usr/bin/true` runs it. Exec alone isn't enough: `true` must read system libraries to start. |
| `macos-latest` | `sandbox-exec-deny-default-blocks-write` | The same profile stops `touch` writing a file. |

The job also prints the `kernel.apparmor_restrict_unprivileged_userns` and `kernel.unprivileged_userns_clone` sysctls.

Results from 9 December 2026 ([run 48381400240](https://github.com/helderberto/sandwright/actions/runs/48381400240)). On `ubuntu-latest`, `kernel.apparmor_restrict_unprivileged_userns` is `1`, yet Bubblewrap works without the workaround.

| Probe | Result | Setup step or fallback |
|---|---|---|
| `bwrap-unshare-all` | PASS | `apt install bubblewrap` if missing. No sysctl change needed. |
| `bwrap-unshare-all` after the workaround | PASS | Not needed today. Keep it as the fix if a runner image starts blocking user namespaces. |
| `bwrap-netns-unix-socket` | PASS | None |
| `systemd-run-user-scope` | PASS | None |
| `sandbox-exec-allow-default` | PASS | None |
| `sandbox-exec-deny-default` | PASS | None |
| `sandbox-exec-deny-default-blocks-write` | PASS | None |

The escape tests run on hosted runners on both platforms, with no self-hosted runner.

## Pinned actions

Each action is pinned to a commit, with its version in a comment. To update one, find the commit of the new tag:

```bash
gh api repos/actions/checkout/git/ref/tags/v7.0.1 --jq .object.sha
```

## Cost

GitHub Actions is free on public repos. On a private repo, each run uses the account's minutes.
