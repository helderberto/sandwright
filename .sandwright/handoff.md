# Handoff: #92 batch header

## Done

- `web/src/lib/batch-header.ts`: progress, budget left, mode, outcome, watch line, startsCollapsed. Unit tests.
- `web/src/components/batch-header.tsx`: header with bar, facts, outcome, Stop batch (confirm) or copy `sandwright stop --batch <id>`. Component tests.
- `run-list.tsx` uses it; collapse tests in `run-list.test.tsx`. Watches, queues and onAct flow in via `batchContext` from `runs-page.tsx`.
- Docs in `docs/dashboard.md`, entry in `changes/92-added.md`.

## Next

- Nothing. Checks run by sandwright.

- Review fix: a batch with a live MachineWatch counts as live, even with no running run. Header shows progress and "watching · checked …", not the outcome; startsCollapsed takes `watching` and never folds it. Tests cover the idle watch.

## Decisions

- An idle watch has no live run, so stopBatch would refuse ("nothing to stop"). Its header shows the copy command instead of the button.

- Write guard (#31) exists, so the header has a Stop batch button. The copy command shows where the dashboard can't write (LAN).
- "Last checked" comes from the repo's saved issue queue (`checkedAt`), the only record of a watch's last poll.
- A finished batch starts collapsed a day after its last run ended, or at once with the existing Display setting.
- App tests fake `Date` at the fixture day, since their 2026-01-10 runs now count as over a day old.
- `RunsPageProps` moved to `runs-page-props.ts`: `runs-page.tsx` was at the 200-line limit.

## Tried and dropped

- None.

## Open questions

- Should "last checked" come from the batch file instead of the queue, if a watch ever polls without saving a queue?
