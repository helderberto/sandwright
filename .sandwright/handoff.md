# Handoff: #164 pair a phone, see and revoke devices

## Done

- `src/devices/`: pairing window (6-digit code, 5 min, 5 wrong tries), device sessions (30 days, hash only), mode-600 store, QR (`uqr`), `awaitPairing`, formatting.
- Server: loopback (remote address loopback + Host localhost) is "this machine": no session, gets CSRF token, can write behind the write guard. Other devices: static shell open, API needs a session cookie, writes and device routes 403. `POST /api/pair`, `POST /api/pairing`, `GET /api/devices`, `POST /api/devices/<id>/revoke`. Old `?token=` links removed.
- Web: Pair this device screen replaces the app on a 401 (also after revoke/expiry); Settings Devices group (this machine only) pairs a phone with code + QR and revokes.
- CLI: `sandwright dashboard pair [--port]`, `dashboard devices [--json]`, `dashboard devices revoke <name|id>`. `--lan` prints plain addresses and points to pairing. `--watch` no longer passes a token.
- Docs: docs/dashboard.md (On your phone, Settings, API, Security), architecture.md, commands-and-runs.md, changes/164-changed.md.

## Next

1. Nothing left. Lint and typecheck pass; dashboard, devices and web tests pass.

## Decisions

- Device files live in `~/.local/state/sandwright/devices.json` and `pairing.json`, passed to the server through `lan.devices`. Without `--lan`, Settings shows pairing needs `--lan`.
- Store uses sync fs, so a read-check-write can't interleave between requests (no parallel wrong-code guesses).
- Session expiry is fixed at 30 days from pairing, matching the cookie's Max-Age.
- App shell is served to unpaired devices so the React Pair screen can load; data stays behind the session.


## Tried and dropped

- Nothing yet.

## Open questions

- Completion lists `--json` for dashboard but not the `pair` and `devices` subcommands: completion has no subcommand support.
- `--lan` now lets this machine write (loopback + Host localhost), where before LAN mode refused every write.
- A loopback request by the LAN name counts as another device, so it needs a session.
