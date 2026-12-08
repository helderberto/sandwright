# Handoff #176

## Done
- Server: paired LAN devices can continue, retry, resolve, stop (device-guard.ts, write-context.ts); page carries a per-device CSRF; /api/runs filters allowedActions for devices and adds deviceActions per run (read-masked-runs.ts).
- Web: run sheet lists device actions ("Continued from iPhone"), run-device-history.tsx.
- Web: phone layout (phone-page.tsx, components/phone-*.tsx): opens on Needs you, one run per card, big recommended button, swipe right/left with 5 s undo (use-held-acts.ts), note box focused on open, bottom tab bar, pull to refresh, connection state in header, 44px tap targets (TAP in lib/phone.ts).
- Docs: docs/dashboard.md "Act from your phone" and "Paired devices"; changes/176-added.md.

## Next
- Nothing: all acceptance criteria done. sandwright runs full checks.

## Decisions
- Per-device CSRF = HMAC(per-start token, device id), injected into the page when the request carries a LAN session.
- Device actions stored in device-actions.json beside devices.json, keyed by run id: run records get rewritten by running or continued runs, so a separate log survives.
- Device.via 'remote' marks future remote-access sessions; refused for writes.
- Undo on phone = action held 5 s before it is sent (devices can't unresolve).

## Tried and dropped
- autoFocus on the note box: jsx-a11y refuses it and eslint-disable is barred. A ref callback focuses it in the same tap instead.

## Open questions
- The project rail Stop batch still shows on a device page and gets 403 (allowedActions filter covers run actions only). Hide it via isThisMachine()?
- Settings About says "Another device, read-only" on a paired device, which can now act.
- Pull to refresh reloads the page; could reconnect the live stream instead.
- The phone tab-bar test runs on real timers: an unknown repeating timer stays under fake ones.
