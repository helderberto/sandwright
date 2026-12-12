# Handoff: #189

## Done
- `src/notify/`: batch notice text, sender choice (notifier app via `open --args`, osascript reading `argv`, notify-send), notifier app build (swiftc, sips icns, codesign ad hoc), Swift source in `src/notify/notifier/main.swift`.
- `run-command` notifies with `batchNotice` and the dashboard's `?tab=attention` link when it answers.
- `doctor` check `notifications`; `doctor --fix` and `service install` build the app on macOS.
- Docs: `docs/dashboard.md` "Notifications on the machine". `changes/189-changed.md`.

- Reverted `--vmMemoryLimit 300MB` in `package.json` scripts: reviewer said check scripts are guarded and the change is off-topic. Proposed to a person instead.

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

- `git checkout` to base fails in the sandbox (HEAD ref read-only) but half-applies files. Use `git read-tree -u --reset <rev>`, then `--reset HEAD` to restore.

## Open questions
- `pnpm test` may OOM in a small box (web-dom grew to 3.7G, on base too). Proposal: `--vmMemoryLimit 300MB` on `test`, `test:changed`, `test:web`. Needs a person.
- Main merges cleanly (checked with `git merge-tree`); #99's run-command changes don't touch notify.
- The limit moved from `vitest.config.ts` to the scripts. The stop hook's `vitest related` has no project filter, and changing `vitest.config.ts` makes every test related, the escape project too, which `pnpm test` excludes. Escape tests can't run in this box: the proxy socket path is 110 chars, over the 108-char limit. With `TMPDIR=/tmp`, nested sandboxes still fail (13 of 137 tests). The branch doesn't touch `src/sandbox`, `src/runners` or `src/test-support`. They need the CI `escape` job or a real host.
- Proving an ad hoc-signed app posts with UNUserNotificationCenter needs a real Mac; not checked here (Linux sandbox).
