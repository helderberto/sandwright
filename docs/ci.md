# CI and releases

Every pull request is checked, and every push to main can cut a release. Both workflows live in `.github/workflows/`.

## Checks on a pull request

`ci.yml` installs with `pnpm install --frozen-lockfile`, pnpm coming from `packageManager` in `package.json`. A `static` job runs typecheck, lint and the Prettier check, then builds the dashboard page, so a broken build fails the pull request instead of the release. None of them depends on the platform, so it runs once, on `ubuntu-latest`.

The `test` job runs every test once, on `ubuntu-latest` with the Node version `.tool-versions` pins, the same as on your machine. The suite doesn't depend on the platform: tests that mention Bubblewrap or Seatbelt only pass the name around, and `pnpm test` skips the escape tests, which start a real sandbox.

The `test-platforms` jobs run the suite again on `ubuntu-latest` with Node `24.14`, the floor in `engines`, and on `macos-15`. They run on every push to main, and on a pull request that changes platform code (`src/sandbox/`, `src/runners/`, `src/host-setup/`, `src/service/`) or the toolchain (`package.json`, `pnpm-lock.yaml`, `.tool-versions`, `.github/`). The account has few macOS runners, and a job that never gets one fails the pull request for nothing.

On CI, integration and dashboard DOM tests get two retries, since a shared runner can push a test past its timeout. Unit tests and escape tests never retry: an escape that succeeds even once is real. A test that passes only on retry still shows in the log, so fix it.

A pull request that changes only `docs/**`, `changes/**` or Markdown files at the repo root skips `static`, `test-platforms` and `escape`, but still runs `test`: tests read the README and the docs, so a docs change can break them. A first `changes` job diffs the pull request against its base. The last job, `ci`, passes when `test` passed and the others passed or were skipped, so require `ci` in branch protection, not the matrix jobs: a skipped job reports no check, and a required check that never reports leaves the pull request waiting.

A job cancelled before it ran a step waited for a runner and never got one, often on macOS. When `sandwright run --pr` picks up the pull request, it reruns such a job once instead of handing it to the agent as a failure. See [Pick up an open pull request](./tasks.md#pick-up-an-open-pull-request).

One failing job doesn't cancel the others, so you see every platform that breaks. Each job has `timeout-minutes`, so a hung test ends in minutes, not hours.

## Escape tests

The `escape` job runs `pnpm test:escape` on `ubuntu-latest` and `macos-15`. That project holds every test that starts a real sandbox: the escape tests, and the `*.sandbox.integration.test.ts` files that run a command or a whole run in sandwright's own sandbox, on Linux and macOS. It runs when a pull request changes `src/sandbox/` or `src/runners/`, and on every push to main, so the check before a merge is the check before a release. The `changes` job sets a `sandbox` output for that, and `ci` counts a skipped `escape` job as a pass. The Linux job installs Bubblewrap with `apt-get install -y bubblewrap`; macOS has Seatbelt built in. See [Sandbox escape tests](./sandbox-and-safety.md#sandbox-escape-tests).

## Runner pinning and retry

Every macOS job runs on `macos-15`, not `macos-latest`. The label moves to a new image without notice, and the escape tests depend on what the image ships: `DEVELOPER_DIR` for the Xcode tools, and no `timeout` command before macOS 27, which the dial helper replaces with a Perl alarm. Move the pin on purpose, after the escape tests pass on the new image.

A job can still fail with "The job was not acquired by Runner of type hosted even after multiple attempts": no runner came. `ci-retry.yml` runs when `CI` completes with a failure. It lists the run's failed jobs, reads each one's annotations, and runs `gh run rerun --failed` when one carries that message and the run is on its first attempt. A second failure stays failed, and a test failure never retries. The decision lives in `scripts/ci/should-retry.ts`, with a unit test. The workflow runs only from the default branch, so a change to it takes effect after the merge.

## Releases on a push to main

Each change adds its changelog entry as a fragment: a file of its own, `changes/<issue or branch>-<section>.md`, such as `changes/41-fixed.md`, holding the entry's text. Runs of one batch each add their own file, so merging one doesn't conflict with the rest, as edits to `CHANGELOG.md` would.

`release.yml` runs the same checks, every job, then releases the fragments together with any entries already under `[Unreleased]` in `CHANGELOG.md`. The release step checks out the latest main, not the commit that started the run: merges keep landing while the checks run, and a release commit on an older main couldn't be pushed. Only one release runs at a time, and a waiting run gives way to a newer one, which releases everything listed. The release commit writes them into `CHANGELOG.md` and deletes the fragments:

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

The escape tests run on hosted runners on both platforms, with no self-hosted runner. A one-off probe on 9 December 2026 ([run 48381400240](https://github.com/helderberto/sandwright/actions/runs/48381400240)) confirmed it: on `ubuntu-latest`, Bubblewrap works without root and without changing `kernel.apparmor_restrict_unprivileged_userns`, a sandbox with `--unshare-net` reaches a bind-mounted unix socket, and `systemd-run --user --scope` sets memory limits. On macOS, `sandbox-exec` runs a `(deny default)` profile and blocks writes. If a runner image starts blocking user namespaces, `sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0` in the escape job is the fix.

## Pinned actions

Each action is pinned to a commit, with its version in a comment. To update one, find the commit of the new tag:

```bash
gh api repos/actions/checkout/git/ref/tags/v7.0.1 --jq .object.sha
```

## Cost

GitHub Actions is free on public repos. On a private repo, each run uses the account's minutes.
