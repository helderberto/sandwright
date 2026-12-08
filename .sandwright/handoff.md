# Handoff: #211

## Done

- `src/commands/adopt-branch.ts` replaces plan-jobs' `fetchBranch`. Order: refuse a live run on the branch (by id), then `branchState`. No worktree: fetch `b:b` as before. Leftover worktree: fetch into `origin/b`, refuse if tracked changes or unpushed commits, else `merge --ff-only` in it. Non-Sandcastle checkout: refuse, naming the path.
- `run-command` passes run records through `hostTools` (`src/commands/host-tools.ts`), split out to keep run-command under 200 lines.
- Unit tests in `adopt-branch.test.ts`, real-git ones in `plan-jobs-adopt.integration.test.ts`. `changes/211-fixed.md`.

## Next

- Nothing required.

## Decisions

- Reuse the worktree instead of removing it. That keeps untracked build output such as `.build/`, and matches `continue`.
- Untracked files don't count as held work. The issue's case had only an untracked `.build/`.
- `records` is optional on `PlanContext`, defaulting to none, so existing tests need no records.

## Tried and dropped

- Nothing.

## Open questions

- Watch mode gets `records` only at runtime, through the spread of `landing.tools`. Its static type doesn't name it.
- Live runs match by branch name only, not repo.
