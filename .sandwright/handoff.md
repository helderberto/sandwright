# Handoff: #117

## Done

- `src/session-hook/`: one script, `main.ts`, wired to `SessionStart` and `PreCompact`. Config (note path, base, sections) base64 on its command line, like the stop hook.
  - SessionStart prints each section that has text, then the live handoff note framed as agent text. Nothing when no piece exists.
  - PreCompact writes a `## At the last compaction` section into the note: commits since base and `git status --short`. Replaces the earlier one.
- Wired in `checkedAgentOptions` (runner and updater), issue section from `sessionSections(job)`. Hook dir mounted read-only always.

- Docs in `docs/concepts.md#handoff-note`, entry in `changes/117-added.md`.

## Next

- Nothing left. sandwright runs the full checks.

## Decisions

- PreCompact writes, not asks: Claude Code shows PreCompact output to no model, so asking can't reach the agent.
- Sections are a generic list: #15/#69 (notes for the next pass) and #64 (main's checks) aren't built yet; they add a section when they land.
- Hook always exits 0; never blocks.

## Tried and dropped

- None.

## Open questions

- Issue body travels on the command line. A huge non-ASCII body could pass Linux's 128 KB per-argument limit.
- SessionStart repeats the issue the prompt already holds, on every session start. Could limit it to `source: compact`.
