# Handoff #176

## Done
- Server: paired LAN devices can continue, retry, resolve, stop (device-guard.ts, write-context.ts); page carries a per-device CSRF; /api/runs filters allowedActions for devices and adds deviceActions per run (read-masked-runs.ts).
- Web: run sheet lists device actions ("Continued from iPhone"), run-device-history.tsx.

## Next
1. Web: phone layout (<640px or coarse pointer): Needs-you triage card, swipe + 5s undo, note box autofocus, bottom tab bar, pull to refresh, connection bar.
2. docs/dashboard.md + changes/176-added.md.

## Decisions
- Per-device CSRF = HMAC(per-start token, device id), injected into the page when the request carries a LAN session.
- Device actions stored in device-actions.json beside devices.json, keyed by run id: run records get rewritten by running or continued runs, so a separate log survives.
- Device.via 'remote' marks future remote-access sessions; refused for writes.
- Undo on phone = action held 5 s before it is sent (devices can't unresolve).

## Tried and dropped

## Open questions
