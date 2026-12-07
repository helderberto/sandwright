# Handoff: #94

## Done

- PR links in rows are named "PR #84 merged": visible text plus "PR".
- One shared sr-only `role="status"` region in App (`aria-label="Announcements"`). `AnnounceContext` lets CopyButton and ProjectActions speak through it. `useRunAnnouncements` speaks run transitions (diffRuns + coalesce titles).
- `name` on the origin, verdict, project selects and the search input.
- Meta description in `web/index.html`. Lighthouse command in `docs/dashboard.md#accessibility`. `changes/94-fixed.md`.

## Next

- Run the Lighthouse command against a built dashboard: no Chrome in the sandbox.

## Decisions

- Row errors were already plain text. Per-row live regions came from CopyButton's sr-only status span.
- Accessible name "PR #84 open" contains the visible "#84 open", so label-content-name-mismatch passes.
- Announcements always on, independent of notification settings.

## Tried and dropped

- Running Lighthouse here: no Chrome or Chromium available.

## Open questions

- Docs use `npx lighthouse`, a one-off person command; AGENTS.md prefers npm scripts. No devDependency added.
