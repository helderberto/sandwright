# Run file

Each run has one file, `~/.local/state/sandwright/runs/<id>.json`. It is the run record the dashboard and `sandwright runs` read. Other tools, such as [grove](https://github.com/helderberto/grove), read it too, to list a run and take it over by hand. They share this file, not code.

```mermaid
flowchart LR
    run[sandwright run] -- "writes at start and on every change" --> file[("runs/&lt;id&gt;.json")]
    run -- "copies the agent's session" --> sessions[("agent's session store, under the worktree")]
    file --> tools["dashboard, sandwright runs --json, grove"]
    tools -- "resume in the worktree" --> sessions
```

## Fields a tool needs

| Field | Meaning |
|---|---|
| `version` | The format, `1`. Skip a file with a version you don't know. |
| `id` | The run's id, also the file's name. |
| `repo` | The project's path. |
| `branch` | The run's branch. |
| `worktree` | Where the branch is checked out. Resume the session here. |
| `agent` | The agent's name, `claude-code`, `codex` or `opencode`. It picks the resume command. `null` in a file from before agents were chosen, which ran `claude-code`. |
| `model` | The agent's model. |
| `sessionId` | The agent's latest session, or `null` before the first pass ends. |
| `status` | `queued`, `running`, `paused`, `done`, `incomplete`, `blocked`, `failed`, `stopped`, `interrupted` or `not-started`. |
| `updatedAt` | When sandwright last wrote the file, as an ISO 8601 time. |

Each entry of `passes` holds the `agent` and `model` the pass ran on, which differ from the run's when a [route or an escalation step](./configuration.md#choose-the-agent-and-model-per-run) moved it. A file from before this version has neither on its passes.

The file holds more, such as passes, reviews, usage and `evidence`, the `name` of each [screenshot](./check-and-merge.md#screenshots-of-ui-changes) kept on this machine. The dashboard serves one at `/api/runs/<id>/evidence/<name>`; the file sits in the folder next to `logPath`, named like the log with `.evidence` in place of `.log`. Those fields can change without a new `version`: read only the ones you need. A new `version` means a field changed its meaning or went away.

A file that sandwright wrote before `version` existed reads as version 1. Its missing fields are `sessionId` `null`, and a `worktree` worked out from `repo` and `branch`.

`status` is as of `updatedAt`. A run whose `pid` is gone while `queued` or `running` is `interrupted`: sandwright says so when it reads the file, and so should a tool that reads it.

## When it is written

- When the run is queued.
- When it starts, and when it moves through a phase, a pass, a check or a review.
- When it pauses at the plan limit, resumes, or ends, however it ends.
- When you resolve, stop, continue or discard it.

Each write replaces the file whole, so a reader never sees half of one. `updatedAt` is set by the write.

`sandwright runs --json` prints the same fields, with the run's short id, allowed actions and triage added.

## Resume a run by hand

The agent runs in a sandbox, which has its own home. When a pass ends, sandwright copies the agent's session out of the sandbox's home into yours, where the agent's own CLI looks for a session started in the worktree.

For Claude Code that is `~/.claude/projects/<worktree path, every character but letters and digits as "-">/<sessionId>.jsonl`. So, in the worktree:

```sh
cd <worktree>
claude --resume <sessionId>
```

Details to know:

- `sessionId` is recorded when a pass ends. A run that dies mid-pass has no session to resume.
- Each pass's sessions are copied, but `sessionId` names only the latest.
- The worktree must still exist. `sandwright clean` removes it, and the session stays in the agent's store.
- A copy that fails is logged in the run's log. It never fails the run.

Another agent adds its own copy step in its adapter, and its own resume command for the tool that reads the file.
