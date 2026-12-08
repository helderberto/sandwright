# Handoff: #164 pair a phone, see and revoke devices

## Done

- All acceptance criteria met and committed (devices module, server routes, web Pair screen + Settings Devices, CLI `dashboard pair`/`devices`/`devices revoke`, docs, changes/164-changed.md).
- Merged origin/main (aecfb88); resolved `web/src/components/states.tsx`: kept main's EmptyPanel version, import only `ServerOffIcon`.
- Devices, dashboard, commands tests, web tests, typecheck, lint on touched dirs pass.

## Next

1. Nothing left.

## Decisions

- Device files in `~/.local/state/sandwright/devices.json` and `pairing.json`, via `lan.devices`. Without `--lan`, Settings says pairing needs `--lan`.
- Sync fs store, so read-check-write can't interleave between requests.
- Session expiry fixed at 30 days from pairing, matching cookie Max-Age.
- App shell served to unpaired devices so the Pair screen loads; data stays behind the session.
- QR dependency: `uqr` (offline, no deps). Run `npm install` if node_modules lacks it.

## Tried and dropped

- Nothing.

## Open questions

- Completion has no subcommand support, so `pair` and `devices` aren't completed.
- `--lan` now lets this machine write (loopback + Host localhost), where LAN mode used to refuse every write.
- A loopback request by the LAN name counts as another device and needs a session.
- package-lock.json on main still says version 0.29.0; left alone.
