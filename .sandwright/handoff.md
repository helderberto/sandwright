# Handoff #68

## Done

- notes: a blocked issue run posts one blocked comment (marker `<!-- sandwright:blocked:<id> -->`) and adds `sandwright-blocked`.
- notes: `findBlockedReply` finds the first writer reply after the latest blocked comment; skips sandwright-marked comments.
- RunNote `from`: a reply note is framed as data ("A reply on the issue") in the prompt.
- commands: `continueBlocked` removes the label, then continues the run with the reply as its note. Returns the issues continued.
- issues: `fetchQueue` leaves out issues labelled `sandwright-blocked`.
- Wired: `planBatch` checks replies after planning (run --issues); watch `onCheck` checks at each poll, and counts continued issues as handled.
- docs/tasks.md "Answer a blocked run on its issue" with Mermaid; changes/68-added.md (AGENTS.md says changes/ files, not CHANGELOG.md).

## Next

Nothing: all acceptance criteria met.

## Decisions

- The blocked comment posts unless notes is `off`: it's a question, not a note.
- Label goes before the continue: a failed label removal can't continue the same run twice.
- A run whose record isn't on this machine, or whose record names another issue, is left alone: another machine's run, or a forged marker, can't take the reply.
- Only a blocked marker posted by a writer counts, and its id must match `RUN_ID_PATTERN`. A non-writer's marker is skipped, so it can't hide the real one.
- Blocked-labelled issues are kept out of the ready queue, so a watch doesn't retry them on a fresh branch while they wait.
- Replies over the 2000-char note cap are trimmed.
- run-command.ts hit max-lines: the end-of-batch summary moved to `batch-summary.ts`.

## Tried and dropped

- Checking replies before planning: the label comes off, so the issue read as ready and got a fresh run beside the continued one.

## Open questions

- With notes `pr-only`, should the blocked comment still post? It does now.
- A writer replying several times before the check: only the first reply is used.
