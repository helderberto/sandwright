# CI and releases

Every pull request is checked. A release is cut on demand ([ADR 0022](./adr/0022-releases-on-demand.md)). Both workflows live in `.github/workflows/`.

## Checks on a pull request

`ci.yml` installs with `pnpm install --frozen-lockfile`, pnpm coming from `packageManager` in `package.json`. A `static` job runs typecheck, lint and the Prettier check, then builds the dashboard page, so a broken build fails the pull request instead of the release. None of them depends on the platform, so it runs once, on `ubuntu-latest`.

The `test` job runs every test once, on `ubuntu-latest` with the Node version `.tool-versions` pins, the same as on your machine. The suite doesn't depend on the platform: tests that mention Bubblewrap or Seatbelt only pass the name around, and `pnpm test` skips the escape tests, which start a real sandbox.

The `test-floor` job runs the suite again on `ubuntu-latest` with Node `24.14`, the floor in `engines`. It runs on a pull request that changes the toolchain (`package.json`, `pnpm-lock.yaml`, `.tool-versions`), and in the release run's CI.

The `test-macos` job runs the suite on `macos-15`, in the release run's CI only, never on a pull request. `pnpm test` holds no macOS-only test: the tests that need macOS start a real Seatbelt sandbox, so they live in `test:escape`, which the `escape` job runs on `macos-15` when the sandbox changes. The account has few macOS runners, and a job that never gets one fails the pull request for nothing.

On CI, integration and dashboard DOM tests get two retries, since a shared runner can push a test past its timeout. Unit tests and escape tests never retry: an escape that succeeds even once is real. A test that passes only on retry still shows in the log, so fix it.

A pull request that changes only `docs/**`, `changes/**` or Markdown files at the repo root skips `static`, `test-floor` and `escape`, but still runs `test`: tests read the README and the docs, so a docs change can break them. A first `changes` job diffs the pull request against its base. The last job, `ci`, passes when `test` passed and the others passed or were skipped, so require `ci` in branch protection, not the matrix jobs: a skipped job reports no check, and a required check that never reports leaves the pull request waiting.

A job cancelled before it ran a step waited for a runner and never got one, often on macOS. When `sandwright run --pr` picks up the pull request, it reruns such a job once instead of handing it to the agent as a failure. See [Pick up an open pull request](./tasks.md#pick-up-an-open-pull-request).

One failing job doesn't cancel the others, so you see every platform that breaks. Each job has `timeout-minutes`, so a hung test ends in minutes, not hours.

## Escape tests

The `escape` job runs `pnpm test:escape` on `ubuntu-latest` and `macos-15`. That project holds every test that starts a real sandbox: the escape tests, and the `*.sandbox.integration.test.ts` files that run a command or a whole run in sandwright's own sandbox, on Linux and macOS. It runs when a pull request changes `src/sandbox/` or `src/runners/`, and in the release run's CI, the check before a release. The `changes` job sets a `sandbox` output for that, and `ci` counts a skipped `escape` job as a pass. The Linux job installs Bubblewrap with `apt-get install -y bubblewrap`; macOS has Seatbelt built in. The VM mode's tests skip themselves when `limactl` or the VM isn't there, which is always the case on CI: the macOS runners have no Lima, so CI never runs them, and neither `pnpm test:escape:vm`. Run both on a Mac with the VM before you change `src/sandbox/`. See [Sandbox escape tests](./sandbox-and-safety.md#sandbox-escape-tests).

## Runner pinning and retry

Every macOS job runs on `macos-15`, not `macos-latest`. The label moves to a new image without notice, and the escape tests depend on what the image ships: `DEVELOPER_DIR` for the Xcode tools, and no `timeout` command before macOS 27, which the dial helper replaces with a Perl alarm. Move the pin on purpose, after the escape tests pass on the new image.

A job can still fail with "The job was not acquired by Runner of type hosted even after multiple attempts": no runner came. `ci-retry.yml` runs when `CI` or `Release` completes with a failure, since a release runs CI as part of its job. It lists the run's failed or cancelled jobs, reads each one's annotations, and runs `gh run rerun --failed` when one carries that message and the run is on its first attempt. A second failure stays failed, and a test failure never retries. The decision lives in `scripts/ci/should-retry.ts`, with a unit test. The workflow runs only from the default branch, so a change to it takes effect after the merge.

## Releases on demand

Run `gh workflow run release.yml` to cut a release. A push to main runs no release job, except to publish a release commit merged by hand.

Each change adds its changelog entry as a fragment: a file of its own, `changes/<issue or branch>-<section>.md`, such as `changes/41-fixed.md`, holding the entry's text. Runs of one batch each add their own file, so merging one doesn't conflict with the rest, as edits to `CHANGELOG.md` would.

`release.yml` runs the same checks, all three, then looks at the latest main. It checks out main, not the commit that started the run: merges keep landing while the checks run. Only one release runs at a time, and a waiting run gives way to a newer one, which releases everything listed.

`main` takes changes only through pull requests, so the release is a pull request too:

```mermaid
flowchart TD
    run["gh workflow run release.yml"] --> ci[checks]
    push[push to main] --> release{"head is chore(release): vX.Y.Z?"}
    release -- no --> nothing[nothing runs]
    release -- yes --> gh
    ci --> head{"head is chore(release): vX.Y.Z?"}
    head -- yes --> gh["GitHub Release vX.Y.Z, tag on that commit"]
    head -- no --> cut["release:cut on a branch"]
    cut -- "no fragment, [Unreleased] empty" --> stop[no release]
    cut -- entries --> pr["release/vX.Y.Z: commit, force-push, open or update the pull request"]
    pr --> dispatch["gh workflow run ci.yml --ref release/vX.Y.Z"]
    dispatch --> watch["gh run watch"]
    watch -- fails --> open[pull request stays open, run fails]
    watch -- passes --> merge["gh pr merge --squash --match-head-commit"]
    merge --> gh
```

A run on a main whose head is not a release commit runs `pnpm release:cut` on a branch `release/vX.Y.Z`, commits `chore(release): vX.Y.Z`, force-pushes it and opens a pull request titled like the commit, with the notes as body. A release pull request already open is reused: the run recuts it from the latest main and force-pushes, and one for another version is closed and its branch deleted. Then it dispatches `ci.yml` on the branch.

Events from the workflow's token start no workflow, except `workflow_dispatch` and `repository_dispatch`, so the pull request alone gets no CI. That is why `ci.yml` has a `workflow_dispatch` trigger. The dispatched run reports the `ci` check on the branch head, which satisfies the required check. The same job finds that run by its head commit (`pnpm release:find-run`), watches it, and squash-merges the pull request with `--match-head-commit`, so a branch that moved is not merged. If CI fails, the job fails and the pull request stays open; the next run recuts it.

A merge made with the workflow's token starts no `release.yml` run, so the same job publishes: it creates the GitHub Release, which makes the tag `vX.Y.Z` on the merge commit, with the notes `release:cut` wrote. The job has a 45-minute timeout for CI.

The other path is manual: `gh workflow run release.yml` on a main whose head is a release commit. `pnpm release:publish` reads the version from the subject, takes the notes from that version's section of `CHANGELOG.md`, and creates the GitHub Release unless it exists. Use it if a release job died after the merge.

The sections of the fragments and of `[Unreleased]` pick the [SemVer](https://semver.org/spec/v2.0.0.html) bump:

| Section | Bump | Before 1.0.0 |
|---|---|---|
| `Removed` | major | minor |
| `Added`, `Changed`, `Deprecated` | minor | minor |
| `Fixed`, `Security` | patch | patch |

The release commit holds the release's `CHANGELOG.md` and `package.json` edits and the deleted fragments. After a release, pull before you commit again.

## Branch protection

A ruleset on `main` enforces:

- changes only through pull requests
- the `ci` status check required
- no force-push and no deletion
- no bypass, for anyone

Releases go through a pull request because the old flow pushed the release commit and tag straight to main, which this ruleset blocks. The workflow has only `GITHUB_TOKEN`, with no GitHub App to bypass the rules, so the release commit passes the same gate as any change.

The merge passes on the required `ci` check alone: the dispatched run on the branch head satisfies it. The workflow doesn't use auto-merge, so the repo setting "Allow auto-merge" can stay off. Squash merge must be allowed. The ruleset covers `main` only, so the force-push to `release/vX.Y.Z` is fine.

## Sandbox on hosted runners

The escape tests run on hosted runners on both platforms, with no self-hosted runner. A one-off probe on 9 December 2026 ([run 48381400240](https://github.com/helderberto/sandwright/actions/runs/48381400240)) confirmed it: on `ubuntu-latest`, Bubblewrap works without root and without changing `kernel.apparmor_restrict_unprivileged_userns`, a sandbox with `--unshare-net` reaches a bind-mounted unix socket, and `systemd-run --user --scope` sets memory limits. On macOS, `sandbox-exec` runs a `(deny default)` profile and blocks writes. If a runner image starts blocking user namespaces, `sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0` in the escape job is the fix.

## Pinned actions

Each action is pinned to a commit, with its version in a comment. To update one, find the commit of the new tag:

```bash
gh api repos/actions/checkout/git/ref/tags/v7.0.1 --jq .object.sha
```

Checkouts in `ci.yml` and `ci-retry.yml` set `persist-credentials: false`, so no later step can push with the workflow's token. Only `release.yml` keeps it, because it pushes the release branch. `pnpm lint:workflows` runs actionlint on every workflow.

## Cost

GitHub Actions is free on public repos. On a private repo, each run uses the account's minutes.
