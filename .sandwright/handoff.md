# Handoff: #189

## Done
- `src/notify/`: batch notice text, sender choice (notifier app via `open --args`, osascript reading `argv`, notify-send), notifier app build (swiftc, sips icns, codesign ad hoc), Swift source in `src/notify/notifier/main.swift`.
- `run-command` notifies with `batchNotice` and the dashboard's `?tab=attention` link when it answers.
- `doctor` check `notifications`; `doctor --fix` and `service install` build the app on macOS.
- Docs: `docs/dashboard.md` "Notifications on the machine". `changes/189-changed.md`.

## Next
- A person on a Mac: build with `sandwright doctor --fix`, run a batch, record whether the notification shows and the permission prompt, in the PR.

## Decisions
- Icon from `web/public/app-icon-512.png`: `docs/assets/icon/app-icon-1024.png` doesn't exist.
- icns via one `sips -s format icns` call, not an iconset and iconutil.
- App launched with `open -n -g -a <app> --args`, so LaunchServices attributes it and the CLI doesn't wait.
- `dashboardUrl` moved out of status-command to share it; tested with a real local server, lint forbids stubbing fetch.
- Notifications check skipped on headless Linux.

## Tried and dropped
- Stubbing fetch in tests: lint rule requires MSW, which isn't installed.

## Open questions
- Proving an ad hoc-signed app posts with UNUserNotificationCenter needs a real Mac; not checked here (Linux sandbox).
