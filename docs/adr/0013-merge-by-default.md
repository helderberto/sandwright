# Merge finished runs by default, after default checks

[ADR 0012](./0012-checks-in-the-loop-and-opt-in-merge.md) added checks inside the loop and made merging opt-in, so an upgrade wouldn't start merging into anyone's branches. In use, opt-in got the default backwards. sandwright exists so agents can keep working while you're away, and a run that waits for you to merge it is a run blocking the next one. Sandcastle, which sandwright builds on, merges by default too: its `merge-to-head` strategy lands the agent's branch when the run ends, and its planner templates merge without a review step.

So merging is now on by default. A run that finishes with commits, and passes its checks, lands the way ADR 0012 describes: an issue run's pull request is merged, or set to auto-merge behind branch protection, and a brief run is merged into the branch the repo has checked out. `--no-merge`, or `"merge": false` in a config's `defaults`, keeps a batch for you to review, with issue runs as draft pull requests.

Everything else in ADR 0012 stands: checks are feedback inside the run, merges run one at a time after the batch, and a branch that changes `.github/` or adds what looks like a secret never merges.

## Default checks, too

Sandcastle's templates also verify by default: they run the project's `typecheck` and `test` scripts, when they exist. sandwright does the same. A project whose config has no `checks` key gets those two scripts from `package.json`, run with the package manager its lockfile points to: pnpm, yarn, bun, or npm with none. npm's placeholder test script, which always fails, is skipped. `"checks": []` turns the defaults off, so `sandwright init` no longer writes it.

## Consequences

- Upgrading changes what a run does: finished work lands without a person reading it. The changelog says so first, and `--no-merge` restores the old behavior.
- A project with no checks, because it lists none and has no `typecheck` or `test` script, merges a run as soon as the agent says it's done. The docs say to give it checks before relying on it, and branch protection with required CI remains the stronger gate for issue runs.

## Considered

- **Keeping opt-in, with `init` writing `"merge": true`.** New projects would merge, but existing ones would keep waiting on a person, and the point of the project would stay one setting away.
- **Merging by default only when the project has `checks`.** Safer, but a hidden rule: the same command would merge in one repo and not another, and adding a check would quietly change what a run does.
