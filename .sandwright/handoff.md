# Handoff: #210

## Done

- `scripts/chunk-budget/`: fails `npm run dashboard:build` on a JS chunk in `web/dist/assets` over 400 kB. Integration test with a fake dist.
- `scripts/precache-list/`: writes `web/dist/precache.json` (every built .js and .css) after the build. `web/src/sw/precache.ts`: the shell worker caches that list on install. Tests for both.
- Lazy: Settings, pairing, header, desktop runs page, phone page (`web/src/lazy-pages.ts`); Reviews panel and run drawer body (`web/src/components/lazy-screens.ts`, body moved to `run-body.tsx`). Fallbacks reuse `ListSkeleton` (now takes a label) and a new `ScreenSkeleton`.
- `web/src/lazy-screens.test.tsx`: each lazy screen shows its skeleton, then its content.
- Entry chunk 368 kB, no Vite warning.

## Next

- Nothing left for the acceptance criteria.

## Decisions

- `web/vite.config.ts` is protected, so no Vite plugin or vendor split. The precache list comes from a post-build script instead.
- Lazy-loading only the issue's screens left the entry at 527 kB (react-dom alone is 207 kB). So the header and both layouts are lazy too. A phone no longer loads the desktop page.
- Both test-support render wrappers preload every lazy screen with a top-level await, so the ~100 existing App tests stay synchronous. `lazy-screens.test.tsx` uses Testing Library directly to see the fallbacks.
- Fonts stay out of the precache list: the page loads only the subsets it uses, and the worker caches those at runtime.

## Tried and dropped

- Awaiting each lazy screen in every existing test: 36 edits, and fragile. Replaced by the preload.
- A single `lazy-screens.ts` for everything: an import cycle through `runs-page` → `run-sheet`.

## Open questions

- The runs page now loads one round trip after the entry. A `modulepreload` hint would remove it, but needs a Vite config change.
