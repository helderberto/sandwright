# Check and merge

To keep agents working without you, sandwright gives each run a way to prove its work, and lands what passes. Both are on by default, like Sandcastle: your `typecheck` and `test` scripts are the checks, and finished runs merge.

## Checks

Checks are commands a run must pass before it counts as done. By default, like Sandcastle's templates, they're your project's `typecheck` and `test` scripts from `package.json`, run with the package manager its lockfile points to, such as `pnpm run typecheck` and `pnpm run test`. To choose your own, list them in `.sandwright/config.json`:

```json
{ "checks": ["npm run lint", "npm run typecheck", "npm test"] }
```

`"checks": []` turns them off. A project without those scripts, such as one that isn't JavaScript, has no default checks: list its own.

The brief lists them for the agent, and says sandwright runs them, so the agent doesn't run the full set itself. Before it finishes, it runs only what covers its change: the tests next to the files it touched, and typecheck or lint for those files when the project can scope them. It runs long commands in the foreground, with their output, so it never sits silent until the idle limit stops it.

When the agent prints the completion signal, sandwright first scans the branch's diff for what looks like a secret: token shapes such as `sk-ant-` or `ghp_`, and the values of the secrets the run was given. Then it runs every check itself, in the run's sandbox, in order. If one fails, the run doesn't stop: the agent's next pass gets the task, the command that failed and the end of its output. It fixes the cause, reruns that one check, and signals again, and sandwright runs them all again. That repeats within `--iterations`. A run that still fails when its passes run out ends as `incomplete`, keeps its branch, and the rest of the batch carries on. The summary names the check that failed.

A secret in the diff counts as a failed check. The agent's next pass gets the file and line, never the matched text, and is told to build a fake secret in tests from parts, such as `['sk', 'live', 'f'.repeat(24)].join('_')`. The same scan still guards publishing, as the last check.

### Lint on each edit

When one of the checks runs lint, such as `npm run lint`, sandwright gives Claude Code a `PostToolUse` hook on `Edit`, `Write` and `MultiEdit`, passed with `--settings`. After each edit, it runs your project's ESLint, from `node_modules/.bin/eslint`, with `--fix` on that file alone. If errors remain, the hook shows them to the agent, which fixes them right away instead of at the checks. It skips files ESLint ignores, and projects without ESLint installed. It runs no typecheck or tests, so each edit stays fast.

## Merging

Merging is on by default, like Sandcastle's `merge-to-head`: agents never wait for you to land their work. Every run that finishes with commits, and passes its checks, lands:

| Task | What merging does |
|---|---|
| GitHub issue | Opens the pull request ready, not as a draft, and squash-merges it, which closes the issue. If branch protection holds the merge back, such as required CI, it turns on auto-merge, and GitHub merges when CI passes. |
| Brief | Merges the branch into the branch your repo has checked out, with a merge commit, on your machine only. Nothing is pushed. |

```mermaid
flowchart LR
    t[task] --> a[agent works] --> d{done?}
    d -- no, passes left --> a
    d -- signals done --> c{checks pass<br/>in the sandbox?}
    c -- "no: failure goes back" --> a
    c -- yes --> m{--no-merge?}
    m -- no --> l[merged]
    m -- yes --> b[branch or draft PR<br/>for you]
    a -- passes run out --> i[incomplete:<br/>branch kept for you]
```

To keep a batch for review, pass `--no-merge`, or set `"merge": false` in a config's `defaults`. A run with no checks, because the project has no `typecheck` or `test` script and lists none, merges as soon as the agent says it's done, so give it checks before you rely on it.

A run that [picked up an open pull request](./tasks.md#pick-up-an-open-pull-request) lands the same way, on that pull request. sandwright pushes to its branch instead of opening a new one, comments with the commits it added, then merges it. With `--no-merge`, the pull request stays open for you. sandwright pushes without force, so the agent merges the default branch in rather than rebasing.

Merges run one at a time after the batch. A run that doesn't merge, because it conflicts with an earlier merge, changes `.github/`, adds what looks like a secret, or finds no branch checked out, keeps its branch and the summary says why. `sandwright continue <run-id>` gives it another pass.

## Make the gate stronger

Your checks run the agent's version of your tests and scripts, so an agent can weaken them on its branch. For issue runs, the stronger gate is GitHub's: protect your default branch with required CI and allow auto-merge in the repo's settings. CI runs from `.github/`, which a run can't change, so a pull request only merges once your real pipeline passes. Start with low-risk tasks, and read what merged. [ADR 0012](./adr/0012-checks-in-the-loop-and-opt-in-merge.md) and [ADR 0013](./adr/0013-merge-by-default.md) explain the design.

---

Previous: [Give it tasks](./tasks.md) · Next: [Commands and runs](./commands-and-runs.md)
