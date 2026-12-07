Priority labels set which ready issues run first: `priority:high`, then unlabelled, then `priority:low`, with the issue number breaking ties. Blocked issues still wait, and a watch reads the labels again at each check.

`sandwright runs --next` (`--json` for scripts) shows that order, and blocked issues with what they wait for. The dashboard shows the same list as Up next.

`sandwright doctor` prints the command that creates the labels when they're missing. `sandwright triage` may suggest a priority, but never sets one. See [Priority](./docs/tasks.md#priority-which-ready-issues-run-first).
