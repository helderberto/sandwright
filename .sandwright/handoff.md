# Handoff #68

## Done

- notes: a blocked issue run posts one blocked comment (marker `<!-- sandwright:blocked:<id> -->`) and adds `sandwright-blocked`.
- notes: `findBlockedReply` finds the first writer reply after the latest blocked comment; skips sandwright-marked comments.

## Next


2. RunNote `from`: a reply is framed as data in the prompt.
3. commands: `continueBlocked` — remove label, continue run with reply as note.
4. Wire into watch checks and `run --issues` start.
5. docs/tasks.md Mermaid, changes/68-added.md.

## Decisions

- The blocked comment posts unless notes is `off`: it's a question, not a note.

## Tried and dropped

## Open questions
