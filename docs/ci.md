# CI and releases

Every pull request is checked, and every push to main can cut a release. Both workflows live in `.github/workflows/`.

## Checks on a pull request

`ci.yml` installs with `npm ci`, then runs typecheck, lint, the Prettier check and every test, then builds the dashboard page, so a broken build fails the pull request instead of the release. Node's version comes from `.tool-versions`, the same as on your machine.

## Releases on a push to main

`release.yml` runs the same checks, then releases what `CHANGELOG.md` lists under `[Unreleased]`:

```mermaid
flowchart LR
    push[push to main] --> ci[checks]
    ci --> cut["release:cut"]
    cut -- "[Unreleased] empty" --> stop[no release]
    cut -- entries --> commit["commit chore(release): vX.Y.Z"]
    commit --> tag[tag vX.Y.Z] --> gh[GitHub Release]
```

The sections under `[Unreleased]` pick the [SemVer](https://semver.org/spec/v2.0.0.html) bump:

| Section | Bump | Before 1.0.0 |
|---|---|---|
| `Removed` | major | minor |
| `Added`, `Changed`, `Deprecated` | minor | minor |
| `Fixed`, `Security` | patch | patch |

The release commit is pushed with the workflow's own token, which starts no new run, so a release can't trigger another. After a release, pull before you commit again.

## Pinned actions

Each action is pinned to a commit, with its version in a comment. To update one, find the commit of the new tag:

```bash
gh api repos/actions/checkout/git/ref/tags/v7.0.1 --jq .object.sha
```

## Cost

GitHub Actions is free on public repos. On a private repo, each run uses the account's minutes.
