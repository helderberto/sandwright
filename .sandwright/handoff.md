# Handoff: #189

## Done
- `src/notify/`: batch notice text, sender choice (notifier app via `open --args`, osascript reading `argv`, notify-send), notifier app build (swiftc, sips icns, codesign ad hoc), Swift source in `src/notify/notifier/main.swift`.
- `run-command` notifies with `batchNotice` and the dashboard's `?tab=attention` link when it answers.
- `doctor` check `notifications`; `doctor --fix` and `service install` build the app on macOS.
- Docs: `docs/dashboard.md` "Notifications on the machine". `changes/189-changed.md`.

- `vitest.config.ts`: web-dom `vmMemoryLimit: '300MB'`. `pnpm test` was OOM-killed (137), on base too; web-dom alone grew to 3.7G. Full suite passes now.

## Next
- A person on a Mac: build with `sandwright doctor --fix`, run a batch, record whether the notification shows and the permission prompt, in the PR.

## Decisions
- Icon from `web/public/app-icon-512.png`: `docs/assets/icon/app-icon-1024.png` doesn't exist.
- icns via one `sips -s format icns` call, not an iconset and iconutil.
- App launched with `open -n -g -a <app> --args`, so LaunchServices attributes it and the CLI doesn't wait.
- `dashboardUrl` moved out of status-command to share it; tested with a real local server, lint forbids stubbing fetch.
- Notifications check skipped on headless Linux.

- Fixed the OOM by recycling vmThreads workers, not by dropping the shared DOM: that keeps #351's speed. The VM's memory is shared with other boxes, so free memory varies.

## Tried and dropped
- Stubbing fetch in tests: lint rule requires MSW, which isn't installed.

- `git checkout` to base fails in the sandbox (HEAD ref read-only) but half-applies files. Use `git read-tree -u --reset <rev>`, then `--reset HEAD` to restore.

## Open questions
- Proving an ad hoc-signed app posts with UNUserNotificationCenter needs a real Mac; not checked here (Linux sandbox).
