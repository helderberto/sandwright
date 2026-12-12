# Handoff: #324 Projects page

## Done
- `web/src/lib/project-rows.ts`: row per configured project (state, last poll, 12-run strip, budget today, open PRs, last failure), sorted needing-you first.
- Table (`projects-table.tsx`, `project-cells.tsx`, `project-watch-toggle.tsx`), skeleton (`ProjectsSkeleton`, shared `projects-layout.ts`/`projects-head.tsx`).
- `/projects` route (`use-page.ts`, `projects-screen.tsx`, `projects-page.tsx`), `G P` and palette item "Open the projects page".
- Docs in `docs/dashboard.md`, `changes/324-*.md`.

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
- Root `vmMemoryLimit: '256MB'`: works for `pnpm test`, but trips the stop hook forever. Reverted.
- `vmMemoryLimit` inside the web-dom project: vitest ignores it, it reads the root config only.
- `512MB`: worker heaps peak near 430 MB, so it never recycled; no gain.
- Main's web tree OOMs too: not caused by this branch.
- Full `pnpm test:web` OOMs in the sandbox at default workers; `--maxWorkers=2` passes.

## Open questions
- `pnpm lint` killed (137) twice in check runs. ESLint peaks ~2.26 GB RSS on this branch and on main alike (measured, `eslint .`). Heap cap 1024 MB aborts (needs more), so no real saving there. `free` shows 1.2-5.3 GB used by processes outside this sandbox namespace, swinging second to second: the OOM kill is VM memory pressure, not code. Reruns pass when memory is free: rerun 2026-12-12 exited 0 with ~1.4 GB available. Stop hook's lint then killed again with ~0.7 GB available; nothing in this sandbox above 105 MB RSS. Dropped idea: `eslint --cache` (stale typed results, and a package.json change reruns every vitest project in the hook). Needs a bigger VM or fewer tenants. Third check-run kill: rerun 2026-12-12 exited 0 again (~2.1 GB available at start). Stop hook killed it again right after; manual rerun passed with ~1.3 GB available. Typed linting (`projectService: true` in the shared config) drives the peak; no change here would lower it without weakening rules. Stopped as blocked.
- `pnpm test` can OOM (exit 137) in a 6 GB sandbox, on main too. Fix: root `vmMemoryLimit: '256MB'` in `vitest.config.ts` (peak 4.2 GB -> 2.9 GB). Reverted here: any change to `vitest.config.ts` or `package.json` makes the stop hook's `vitest related` rerun every project, escape included, which fails (socket path too long) and OOMs. Needs its own PR plus a hook limited to `pnpm test`'s projects.
- If `/api/machine` never answers, the page stays on its skeleton.
- Palette and `G P` live on the runs page only, as before.
- Stop hook's `vitest related` (app.tsx pulls in most web-dom tests) killed (137) with 15 s timeouts. Retried by hand with `--maxWorkers=1` on 3 files: still killed, with 70 MB-1.5 GB free at start. Memory outside this sandbox (4-5.7 GB of 5.9 GB) leaves no room. Blocked on the environment.
