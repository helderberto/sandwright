# Handoff: #324 Projects page

## Done
- `web/src/lib/project-rows.ts`: row per configured project (state, last poll, 12-run strip, budget today, open PRs, last failure), sorted needing-you first.
- Table (`projects-table.tsx`, `project-cells.tsx`, `project-watch-toggle.tsx`), skeleton (`ProjectsSkeleton`, shared `projects-layout.ts`/`projects-head.tsx`).
- `/projects` route (`use-page.ts`, `projects-screen.tsx`, `projects-page.tsx`), `G P` and palette item "Open the projects page".
- Docs in `docs/dashboard.md`, `changes/324-*.md`.
- `pnpm test` OOM (exit 137) fixed: root `vmMemoryLimit: '256MB'` in `vitest.config.ts`. Peak total memory 2.9 GB, was 4.2+ GB in one process.

## Next
- Person: Lighthouse 100 and CLS 0 at 1440 and 390 in a real browser.

## Decisions
- Last poll = the issue queue's `checkedAt` (only recorded poll time).
- Budget used = runs of the live watch batch finished today (same as the rail's Limits). No watch → 0 used.
- Open PRs = distinct `prUrl` of unresolved runs not merged by sandwright.
- Last failure = newest failed/interrupted/incomplete/blocked run.
- Sort: runs needing attention, then budget spent, then paused, then the rest; ties by name.
- "not watching" shows as "stopped" (issue wording).
- `G P` now opens the page instead of focusing the rail.
- Read-only: Pause/Resume rendered disabled with the read-only reason.
- Skeleton shows while runs load or machine is still `NO_MACHINE`.

## Tried and dropped
- `vmMemoryLimit` inside the web-dom project: vitest ignores it, it reads the root config only.
- `512MB`: worker heaps peak near 430 MB, so it never recycled; no gain.
- Main's web tree OOMs too: not caused by this branch.
- Full `pnpm test:web` OOMs in the sandbox at default workers; `--maxWorkers=2` passes.

## Open questions
- Stop hook runs `vitest related` with no `--project`. Because `vitest.config.ts` changed, that reruns every project, escape included. Escape tests fail in this sandbox the same way on main's config: `listen EINVAL` (socket path past Linux's ~107-byte limit under the long TMPDIR), plus SIGKILLed forks. `pnpm lint`, `pnpm typecheck` and `pnpm test` pass. Fix belongs in the hook (pass `pnpm test`'s projects), not this branch.
- If `/api/machine` never answers, the page stays on its skeleton.
- Palette and `G P` live on the runs page only, as before.
