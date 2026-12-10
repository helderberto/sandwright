The watch continues a branch an earlier run kept with commits, as `run --issues` does, instead of starting over.
A watch closes a pull request it can't catch up with main after two tries, with a comment saying why, and runs the issue again from the current main with the old run's note. After a second failure the issue is marked `hitl`. A pull request a person opened is never closed.
A restarted run that still can't land counts toward the project's health gate, like any failed run.
