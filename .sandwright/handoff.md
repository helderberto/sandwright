# Handoff #211

## Done

- No new code needed: main already has the fix in a97cb7d (#219). `src/commands/adopt-branch.ts` reuses a clean leftover worktree. It refuses a worktree with uncommitted or unpushed work, naming the path and what it holds. It refuses a branch a live run holds, giving the run id.
- Tests cover every criterion: `src/commands/adopt-branch.test.ts` and `src/commands/plan-jobs-adopt.integration.test.ts`. All pass. CHANGELOG already has the entry.

## Next

- Close #211 as done by #219.

## Decisions

- No code change, because the work already exists.

## Tried and dropped

- None.

## Open questions

- Why was #211 still queued after #219 merged? Maybe #219 didn't close the issue.
