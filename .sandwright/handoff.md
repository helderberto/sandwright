# Handoff: #177 notification action buttons

## Done
- `lib/notify.ts`: a run needing you carries `step` (Continue/Retry, when allowed). `lib/notify-group.ts`: 2+ runs needing you → one "N runs need you" notice (`triage: true`).
- `lib/show-notification.ts`: actions via the service worker where `Notification.maxActions > 0`; plain notification elsewhere.
- `sw/notification-click.ts` + `shell-worker.ts`: a step tap posts a message to the open dashboard (no client → opens the run). Triage opens `TRIAGE_URL` (`/?tab=attention&triage=1`).
- `hooks/use-notification-actions.ts`: `useNotificationSteps` (in `usePageWriters`, runs `quick.act` with the page's token) and `useTriageLink` (in `useTriageMode` and the phone page).
- Tests beside each; app tests in `app-notification-actions.test.tsx` and `app-settings-notify.test.tsx`.
- `docs/dashboard.md` platform table, `changes/177-added.md`.

## Next
- Nothing in code. A person checks the platform table on real devices.

## Decisions
- The worker holds no write token, so it never posts actions itself: the open page takes the step, like a tap. With no page open, the step button opens the run.
- Triage goes through a URL param, not a message, so it works when the worker must open a new window and from a plain notification click.
- Step messages are taken by `usePageWriters`, triage link by `useTriageMode`: `runs-page.tsx` sits at the 200-line cap.
- App test mocks `postAction` (the action layer), not `fetch`: no new lint suppression.
- `show-notification.test.ts` suppression pruned: the rewrite dropped its `vi.waitFor`, and `eslint .` fails on unused suppressions.

## Tried and dropped
- Calling the hook from `runs-page.tsx`: pushed it over `max-lines`.

## Open questions
- A step message reaching a page other than runs/phone (Settings, Report, run page) is dropped. Worth an App-level listener?
- Platform table comes from browser docs (MDN compat), not devices.
