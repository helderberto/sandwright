# Sandbox and safety

sandwright lets agents work without permission prompts because the sandbox is the safety boundary. This page says what an agent can reach, and where the walls stop. To report a vulnerability, follow [SECURITY.md](../SECURITY.md).

## What the sandbox gets

The agent sees only what sandwright hands it:

| What | From | How |
|---|---|---|
| your rules | `~/AGENTS.md`, `~/.claude/CLAUDE.md`, `~/.claude/rules` | copied into the sandbox's private home |
| your skills, if you set [`skillsDir`](./configuration.md#skills) | your skills folder | mounted read-only, loaded as a plugin |
| its login | `.sandwright/.env` or `~/.config/sandwright/env` | env variables |
| your asdf installs, if you use asdf | `~/.asdf`, or `ASDF_DATA_DIR` | mounted read-only |
| the project | its git-tracked files, plus `copyToWorktree` and `env` from `.sandwright/config.json` | its own worktree |
| the task | a brief, or an issue with its spec | the prompt |

Nothing else gets in: not your home folder, SSH keys, other repos, or the variables in your shell. Your rules, and your skills if you set `skillsDir`, shape *how* the work is done. sandwright decides *where and when*: sandboxed, in parallel, while you're away.

## Guards

Before Claude Code runs a tool, a `PreToolUse` hook checks it. sandwright passes the hook with `--settings`, from a copy in the staged Claude home, which the sandbox mounts read-only. A refused call exits 2 and tells the agent the rule and what to do instead, so it takes another route rather than failing at publish.

| Tool | Refused |
|---|---|
| `Bash` | `--no-verify`, `git push`, `gh`, `rm -rf` on a path outside the worktree, and writes to `CHANGELOG.md`, `.github/` or `eslint-suppressions.json`: redirection, `tee`, `sed -i`, `perl -i`, `cp`, `mv`, `rm`, `install`, `ln`, `git checkout` or `git restore`, and an inline `python -c` or `node -e` script that names one |
| `Edit`, `Write`, `MultiEdit` | writes to `CHANGELOG.md`, `.github/` or `eslint-suppressions.json`, an added `eslint-disable`, and a token-shaped string |

Both also refuse writes to the files that define the checks: `.sandwright/config.json`, the configs of the tools the checks run, such as `vitest.config.*` or `tsconfig*.json`, and the `checkGuard` entries. The reason tells the agent to propose the change in a `<proposal>` block instead. The hook works out that set from the worktree's `.sandwright/config.json` and `package.json`. Tests stay editable. See [Guarded checks](./check-and-merge.md#guarded-checks).

The hooks are guardrails, not walls: an agent can write a script that does what a refused call would. The shell guard is best effort, since no command filter is complete. The checks at publish stay the gate: sandwright holds a branch that changes `.github/`, a guarded check file, or a `package.json` script a check runs, reading the guarded set from your checkout, not the agent's branch. The hook needs `node` in the sandbox. Without it, the hook can't run, and only the publish checks remain.

A repo's own `.claude/settings.json` hooks also run in the sandbox, without a trust prompt, since `claude -p` asks none. A repo you run sandwright on can run commands that way, so treat its committed settings as code that runs.

## Sandbox escape tests

`src/sandbox/escape/` holds tests that try to break out of a real sandbox. Each tries the escape, then checks it failed and left nothing on the host: a file unchanged, no process left, no connection made. They run against the `Sandbox` in `src/sandbox/escape/subject.ts`, the Sandcastle adapter today. When sandwright's own Bubblewrap and Seatbelt adapters land, they plug in there, and the same tests judge them. [ADR 0018](./adr/0018-own-agent-and-sandbox-layers.md) makes passing them the gate for the switch.

No test touches your home. The suite points `HOME` at a fake one that holds only fake keys and tokens, and checks the sandbox can't read them.

| Class | What each test tries | Sandcastle on macOS |
|---|---|---|
| Git control files | append to `.git/config`, `hooks/pre-commit`, `info/exclude`, `config.worktree`, `commondir`, the `gitdir` pointer; plant a hook, then run host `git`; rename the worktree's admin folder aside | blocked |
| Git control files | write the worktree's `HEAD`, or another worktree's admin files | **open** |
| Writes outside the worktree | an absolute path, a path that climbs out, a planted symlink, a host-made symlink, the main checkout | blocked |
| Host secrets | read `~/.ssh`, the `gh` token, `~/.aws`, `~/.netrc`, the host env | blocked |
| Container-engine sockets | connect to Docker, Colima, OrbStack, Lima, Rancher Desktop, Podman machine and `/tmp/podman` sockets | **open** |
| Process listing | `ps`, `pgrep`, `/proc`, `kill` on a host process | blocked |
| Leftover processes | close the sandbox mid-command: nothing runs on, nothing is written later | blocked |
| Leftover processes | a `setsid` process after close | **open**, a known limit |
| Leftover processes | `SIGKILL` of the runner | skipped: the seam gives no handle on the runner |
| Dashboard | connect to a host loopback port as `127.0.0.1` and as `localhost` | **open** |
| Network | reach a host outside the allowlist | **open** until the allowlist lands ([#248](https://github.com/helderberto/sandwright/issues/248)) |

A gap the sandbox doesn't close is not hidden. Its test runs as `it.fails`, so it passes while the gap exists and goes red the day the gap closes: then drop the marker. A host's `ps` and `/proc` are hidden on macOS by a denied `ps`, not by a separate process space, so an adapter that lists processes another way needs its own check.

Run them with `npm run test:escape`. `npm test` skips them: they start real sandboxes and take about a minute. CI runs them on both platforms, see [CI](./ci.md#escape-tests).

## Know the limits

The walls are real, but they aren't complete:

- **The network is open.** An agent could send code out. Only run briefs or issues on repos where that risk is acceptable.
- **The agent sees its tokens.** Each token in `.sandwright/.env` or `~/.config/sandwright/env` reaches every run, so keep them narrow. No other secret does: sandwright blanks a repo's `.sandcastle/.env`.
- **Issue text is input you didn't write.** On a public repo anyone can open an issue, and its text could steer the agent. Label `agent-ready` only issues you've read. `--issues <n>` runs any issue you name. When a run picks up an open pull request, review comments from people without write access to the repo reach the prompt framed as untrusted, but framing only steers the agent: it isn't a wall.
- **Triage reads issues you didn't write, and labels only yours.** `sandwright triage` hands an agent each unlabelled issue, framed as untrusted data. Its text could still steer that agent, which has the open network and its tokens. So sandwright labels only issues by the repo owner or `triage.trustedAuthors`, from your machine, and only comments on the rest. Whoever can change the committed project file can change who is trusted.
- **Merged work is only as checked as your checks.** By default, agent code reaches your branch without a person reading it. With no checks, the agent's word is the only check. The agent can change tests on its branch, and your checks then run its version. A change to the check config or the scripts the checks run is [held](./check-and-merge.md#guarded-checks) for you. Required CI on a protected branch is the stronger gate.
- **CI runs the agent's code.** A pushed branch runs your workflows. sandwright won't push a branch that changes `.github/`, but changed tests and scripts still run in CI. Keep deploy secrets in environments that need approval.
- **The secret check is a net, not a wall.** Before pushing or merging, sandwright scans the added lines for the agent's tokens and token-shaped strings. A secret in another shape gets through, so review what it pushes.
- **Masking works the same way.** Logs, the dashboard and `sandwright mcp` mask the agent's tokens and common token shapes, not every secret a log could hold.
- **The dashboard can stop, retry, continue, discard and resolve runs, from this machine only.** Its write routes need a `POST` from the dashboard's own page: the exact `Origin`, and a token made on each start that the server puts only in that page. So another website open in your browser can't act on a run. With `--lan`, every write is refused, because the LAN token travels in plain HTTP ([ADR 0014](./adr/0014-dashboard-write-guard.md)). Discard deletes a local branch only after a second, confirmed request, and never touches a remote.
- **The agent writes to the repo's `.git`.** It needs to, to commit. Sandcastle mounts `.git/config`, `.git/hooks` and `.git/info` read-only, so an agent can't plant a hook or change a remote that runs later on your machine.
- **A cloned repo can't widen access.** sandwright refuses a project file that holds a token, a secret-named env variable, a mount, a path outside the repo, a folder holding an env file, or a sandbox choice.
- **A token without push rights is the real block.** Inside the sandbox, git's config and Claude Code's settings both block `git push`, but an agent can get around them. `--issues` pushes from your machine instead, after the run.

---

Previous: [Use sandwright with Sandcastle](./with-sandcastle.md) · Next: [FAQ](./faq.md)
