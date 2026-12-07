# Handoff #68

## Done

- notes: a blocked issue run posts one blocked comment (marker `<!-- sandwright:blocked:<id> -->`), creates the `sandwright-blocked` label (`gh label create --force`, fixed colour and description), then adds it.
- notes: `findBlockedReply` finds the first writer reply after the latest blocked comment; skips sandwright-marked comments.
- RunNote `from`: a reply note is framed as data ("A reply on the issue") in the prompt.
- commands: `continueBlocked` removes the label, then continues the run with the reply as its note.
- issues: `fetchQueue` leaves out issues labelled `sandwright-blocked`.
- Wired: `planBatch` checks replies after planning (run --issues); watch `onCheck` checks at each poll.
- docs/tasks.md "Answer a blocked run on its issue" with Mermaid; changes/68-added.md.

## Next

Nothing: all acceptance criteria met, reviewer's missing-label finding fixed.

## Decisions

- Label created on each blocked run, not at setup: no setup step exists for labels, and `--force` makes it idempotent. Fixed colour, since gh picks a random one otherwise and `--force` would rewrite it.
- The blocked comment posts unless notes is `off`: it's a question, not a note.
- Label goes before the continue: a failed label removal can't continue the same run twice.
- A run whose record isn't on this machine, or names another issue, is left alone.
- Only a blocked marker posted by a writer counts, and its id must match `RUN_ID_PATTERN`.
- Replies over the 2000-char note cap are trimmed.

## Tried and dropped

- Checking replies before planning: the label comes off, so the issue read as ready and got a fresh run beside the continued one.

## Open questions

- With notes `pr-only`, should the blocked comment still post? It does now.
- A writer replying several times before the check: only the first reply is used.
- A token without label-create rights still fails quietly (warned); issue then stays ready.
