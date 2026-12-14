# Evals

A change to a prompt, an agent or a model shows up as bad pull requests days later. An eval catches it first: it replays past issues that went well, and scores what comes out.

```mermaid
flowchart LR
    A[Finished run] -- eval add --> B[Eval set]
    B -- eval run --> C[Throwaway worktree at the base commit]
    C --> D[Run with --no-merge, several trials]
    D --> E[Score]
    E --> F[Saved per version]
    F -. last result .-> E
```

## Freeze a run

```bash
sandwright eval add hpc5m0
```

The run must be `done` and come from an issue. sandwright saves the issue's title and text, the commit the run started from, and its outcome to `.sandwright/evals/cases/<issue>.json`. Freezing the same issue again replaces its case. Secrets in the text are masked before it is saved. Commit the folder to share the set.

## Replay the set

```bash
sandwright eval run
sandwright eval run --only 12 --trials 1
```

Each case runs in a throwaway worktree at its base commit, as a brief made from the frozen issue, with `--no-merge`, `--trials` times (default 3). The worktree is removed after each trial.

| Option | Does |
|---|---|
| `--only <issue...>` | Replay only these issues: a quick check |
| `--trials <n>` | Trials per case (default 3) |
| `--budget <usd>` | Stop once the trials cost this much, at list price (default 20) |
| `--stop-after <n>` | Stop once this many trials failed their checks (default 3) |
| `--repo <path>` | The repo whose set to use (default: current folder) |

A trial is scored on its checks passing, the last reviewer verdict, the rework passes it needed after the first, its cost and its time. The report averages the trials of each issue and shows the last saved result beside them. A run that stops early says why.

## Compare versions

Every `eval run` saves its result to `.sandwright/evals/results/<version>-<time>.json`, where the version is sandwright's own. The next run is compared with the newest file there, so run the eval before and after you change a prompt, agent or model.
