# Handoff: #173

## Done

- `src/notes/`: running comment, PR Notes section, evidence comment, secret withholding and trimming (`safe-text.ts`), handoff note section parser, gh calls (`github-notes.ts`), `createNotes` (`track` wraps a run's save, `finish` runs after landing).
- `notes` in `.sandwright/config.json`: `issue-and-pr` (default), `pr-only`, `off`.
- Wired: `RunContext.notes` in `run-items.ts`, built in `run-command.ts`.
- Docs: tasks.md, check-and-merge.md, configuration.md, architecture.md. `changes/173-added.md`.

## Next

- Nothing required. Optional: notes for `publishDone` / `publishApproved` (resume and approve paths) don't post notes.

## Decisions

- Comments found again by hidden HTML markers (`<!-- sandwright:run:<id> -->`), so a restarted process edits, never posts twice. Evidence posted only when its marker is absent.
- Last body sent is cached per run: unchanged notes cost no gh call (activity saves).
- Hooked by wrapping `save`: every record change (start, pass, phase, handoff) moves the notes. Final state via `finish` after landing, which knows whether it merged (`merge === 'merged'`).
- PR Notes written after the PR opens (`gh pr view` + `gh pr edit`), not in `publishRun`: one code path for new and adopted PRs. Adopted PRs update on each pass.
- "Can't go on": failed, incomplete, or done with an error (held / not published / not merged). Stopped by you: no evidence.
- Commit subjects in the evidence comment go through `safeText` too (reviewer finding): secrets withheld, backticks swapped.
- Secrets: per line; a flagged line becomes "(withheld: looked like a secret)". Backticks swapped so agent text can't close a code block. Sections trimmed to 1500 chars; check output keeps its tail.
- gh failures only warn: notes never stop a run.

## Tried and dropped

- Heredocs in bash: sandbox forbids temp files. Use the Write tool.

## Open questions

- "Replying on the issue" in How to continue waits on #68.
- "What's needed" uses the note's Open questions; #65's structured question isn't there yet.
- `create-notes.test.ts` is ~240 lines; could split by describe block.
