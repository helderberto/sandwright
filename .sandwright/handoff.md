# Handoff #193

## Done

- `catchUpWithMain` (src/merge): merges the default branch before review; aborts on conflict, resets on failed check, skips checks when already up to date. Unit + integration tests.
- `reviewOnMain` (runners/sandcastle): fetches main on the host, catches up, then reviews. Wired into sandcastle-runner.
- Reviewer prompt: a criterion the default branch already meets is not a finding. Optional "Files at HEAD" section, framed as `untrusted-file`.
- `runReviewer`: on `changes` naming files, asks once more with those files at HEAD (capped 20 KB each).
- Review diff base: `reviewOnMain` passes the fetched main ref as `review.main`; `reviewDiffCommand` diffs against `merge-base HEAD <main>`, falling back to the run base.
- changes/193-fixed.md.

## Next

- Nothing required. Full `npm test` / lint / typecheck run by sandwright.

## Decisions

- Catch-up has no agent fix pass: a conflict or failed check leaves the branch as it was. The keeper (#169) handles that at merge.
- Checks rerun after a real merge, so a merged branch never lands unchecked.
- Recheck with named files instead of guessing paths from the task; `--tools ''` kept.

## Tried and dropped

- `git merge-tree` read-only diff: needs git >= 2.38 in the sandbox, and doesn't bring the branch up to date as the issue asks.

## Open questions

- Without a fetched main, `reviewDiffCommand` still diffs against origin/HEAD, falling back to local `main`, then the run base.
- The recheck costs a second reviewer call on every `changes` verdict that names a file.
