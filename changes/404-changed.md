A batch's preflight reads the base branch's CI result with `gh` on the host before it runs any check. Green starts the runs. Red refuses and names the failing check. Pending waits up to 30 minutes, then the checks run locally, as they do with no CI.

A red check unrelated to your tests, such as a deploy or coverage, would refuse every run. List it in the new `preflight.ignoreChecks` setting (a trailing `*` matches a prefix, as in `deploy *`), or pass `--skip-preflight`.

Locally, a failing test file reruns serially once, only in a Node project that depends on `vitest`, so a load-induced timeout no longer blocks a run. The check of `main` after a merge never reruns serially, so a failure that only shows in parallel still reverts.
