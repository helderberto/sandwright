# Run checks inside the loop, and merge finished runs when asked

> Merging is now on by default: [ADR 0013](./0013-merge-by-default.md) changes the "Merging is opt-in" part below. The rest stands.

sandwright was built to let agents work while you're away. Until now a run ended on a branch, or a draft pull request, and waited for you. Ten runs overnight meant ten branches to review and merge in the morning, and the agents sat idle until you did. You want them to keep going: finish a task, prove it works, land it, and move on to the next, with only the runs that couldn't make it waiting for you.

Two things were missing: a way to know a run's work passes your checks, and a way to land it.

## Checks are feedback, not a wall

`checks` in `.sandwright/config.json` is a list of commands, such as `["npm test", "npm run lint"]`. The brief tells the agent to run them before it says it's done. When the agent prints the completion signal, sandwright runs them itself, **inside the run's sandbox**, one after another. If one fails, sandwright doesn't stop the run. It starts the agent's next pass with the task, the command that failed and the end of its output. The agent fixes it and signals again, and the checks run again. That repeats within the run's `--iterations`.

A run whose checks still fail when its passes run out ends as `incomplete`, with its branch kept, and is never merged. The rest of the batch carries on. Nothing waits for a person.

Why inside the sandbox: the checks run code the agent wrote, such as its tests and its build scripts. On the host, that code would run with your files, your keys and your network. In the sandbox it has only what the agent had.

Why sandwright runs them and not only the agent: an agent can say it ran the tests when it didn't, or run the wrong ones. A check sandwright runs is a check that ran.

Why not a gate on the host after the run, as first proposed: it would run the agent's code outside the sandbox, and a failure could only stop the run, not fix it. Feeding the failure back is what Sandcastle's templates do through the prompt, and what CI-fixing loops such as WRALPH do after the push. Doing it inside the run catches it before anything is pushed.

## Merging is opt-in

`--merge` on `sandwright run`, or `"merge": true` in a config's `defaults`, lands every run that finished with commits and passed its checks:

- **An issue run** opens its pull request ready for review, not as a draft, and merges it with `gh pr merge --squash`. If the repo's branch protection holds the merge back, such as required CI checks, it turns on auto-merge instead, so GitHub merges once they pass. The pull request says `Closes #N`, so the issue closes when it merges. If neither works, the pull request stays open and the summary says why.
- **A brief run** is merged with `git merge --no-ff` into the branch your repo has checked out, on your machine, like Sandcastle's `merge-to-head` strategy. Nothing is pushed. A conflict, a detached HEAD or a checked-out `sandwright/` branch aborts the merge, keeps the run's branch and reports it.

Merges happen one at a time after the batch, so two runs never merge into the same branch at once. A later run can conflict with an earlier one's merge: it keeps its branch, and `sandwright continue` gives it another pass.

Merging is off by default. Turning it on means agent code reaches your default branch without a person reading it, which is a choice each repo should make, not one an upgrade makes for it. `sandwright init` writes a config with `checks` ready to fill in.

## What still stops a merge

The guards that stop a push stop a merge too, because they're about safety, not quality:

- a branch that changes `.github/`, which could run code with the repo's secrets, or change the CI that gates the merge;
- a branch that adds what looks like a secret.

Your checks are only as good as the agent leaves them. An agent can weaken a test or a script on its own branch, and the checks then run that weakened version. Branch protection with required CI that runs your workflows from `.github/`, which no run can change, is the stronger gate for issue runs. Start with low-risk tasks, and read what merged.

## Considered

- **A reviewer agent before merging.** A second agent that reads the diff against the task catches what tests miss. It's a good next step, and fits the same loop: its notes would be another pass's feedback.
- **Merging as each run finishes**, rather than after the batch. Later runs still started from the same commit, so it wouldn't avoid conflicts, and serializing after the batch is simpler. Worth revisiting with a continuous mode, where new runs start from what merged.
- **Merging by default.** It's what the project is for, but it changes what an upgrade does to your branches. Opt-in, with `init` pointing at it, keeps that choice yours.
