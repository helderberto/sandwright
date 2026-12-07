# Human in the loop

sandwright works on its own, but some calls stay yours. This page lists what it leaves for you, and what it picks up without you.

## What waits for you

- A run that failed, ended incomplete, was stopped or was interrupted shows under Needs attention in the [dashboard](./dashboard.md). Retry it, continue it, discard it or resolve it: see [Manage runs](./commands-and-runs.md#manage-runs).
- With `--no-merge`, every finished run waits on its branch, an issue run as a draft pull request, for you to review.
- An issue labelled `hitl` needs a person for part of it. It isn't `agent-ready`, so `sandwright run --issues` without numbers leaves it. See [Let an agent triage](./tasks.md#let-an-agent-triage).

## Your stops stay stopped

A batch you stopped with Ctrl-C or `sandwright stop --batch`, and a run you stopped, discarded or resolved, is never started again on its own.

## After a restart or a crash

A restart, a crash or a closed lid ends `sandwright run` partway. sandwright saves each batch's plan as it goes, so nothing is lost: `sandwright resume` continues the runs that were working, starts the queued ones, publishes what finished, and restarts a watch. It asks first, unless you add `--yes`.

With `sandwright service install`, that happens at each login without you. A run is resumed at most twice in a row, then left for you. See [Pick up after a restart](./commands-and-runs.md#pick-up-after-a-restart).
