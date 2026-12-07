# Handoff: #153 install as an app

## Done

- Cherry-picked the brand-pass manifest commit (df92952: manifest, icons, `<link rel="manifest">`), not yet on main.
- `web/src/sw/`: shell worker. Shell files cache-first per build; navigations network-only with an offline page; `/api/*`, writes, other origins never touched. Old build caches dropped on activate.
- `web/src/lib/register-shell-worker.ts`: registers `/assets/shell-worker-*.js?build=<main chunk URL>` with scope `/`, prod only.
- Server adds `Service-Worker-Allowed: /` when the request has `Service-Worker: script` and is a `.js` file. No other header changed.
- Notifications fall back to `registration.showNotification` when `new Notification` throws (Android installed app); worker `notificationclick` opens the run.
- `useInstallPrompt` in App; Install entry in the header Appearance menu and a Settings "Install" group; iOS hint.
- Docs (`docs/dashboard.md#install-it-as-an-app`), `changes/153-added.md`.

## Next

- Nothing required. Manual check in a real browser: install, offline page, rebuild swap.

## Decisions

- `web/vite.config.ts` is guarded, so no fixed `/sw.js`. Used Vite `?worker&url` (hashed, under `/assets/`) plus the `Service-Worker-Allowed` header for root scope.
- Build id = main chunk URL in the worker's query: a new build means a new worker URL, a new cache, old ones dropped.
- Page (index.html) never cached: it carries the per-start CSRF token, and network-first guarantees no old UI with new data.
- "Header menu" = the Appearance dropdown, which already holds other prefs (runs per page).

## Tried and dropped

- Fixed `/sw.js` rollup entry with a `define`d build id: needs vite config change (guarded).

## Open questions

- Should brand-pass merge first? The cherry-picked commit is identical, so a merge should be clean.
- Offline page shows only when the worker is active: never over `--lan` HTTP.
