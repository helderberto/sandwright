# Handoff #193

## Done

- `catchUpWithMain` (src/merge): merges default branch before review; aborts on conflict, resets on failed check.
- `reviewOnMain`: fetches main on host, catches up, reviews diff against `merge-base HEAD <fetched main>`.
- Reviewer prompt: criterion base already meets is not a finding. Recheck with named files at HEAD.
- Merged origin/main (clean). Runner/merge tests, typecheck, lint pass.

## Next

- Nothing. sandwright runs full checks.

## Decisions

- Catch-up has no agent fix pass; keeper (#169) handles conflicts at merge.
- Recheck with named files, `--tools ''` kept.

## Tried and dropped

- `git merge-tree` read-only diff: needs git >= 2.38, doesn't update branch.

## Open questions

- Recheck costs a second reviewer call per `changes` verdict naming a file.
