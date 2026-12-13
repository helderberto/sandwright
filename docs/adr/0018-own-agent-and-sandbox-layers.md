# Own the agent and sandbox layers, with a sandbox module inside sandwright

sandwright runs every agent through Sandcastle, so it gets only the agents Sandcastle ships, and it follows a pre-1.0 API it doesn't control.

sandwright is also meant to run on a server, beside grove and the projects built with it, all maintained by one person.

So sandwright owns the layers it depends on most:

- **Seams in sandwright.** An `Agent` interface (how an agent starts headless, how its output stream is read, its login check) and a `Sandbox` interface (create a worktree's jail, exec in it, tear it down). Sandcastle becomes one `Sandbox` adapter in `src/runners/sandcastle/`. This is the second agent that [ADR 0007](./0007-vendor-neutral-agents.md) waited for.
- **Agent adapters live in sandwright**, in `src/agents/<agent>/`, whatever sandbox runs them. A new agent no longer waits for a Sandcastle provider.
- **A sandbox of our own, as a module of sandwright**, in `src/sandbox/`, in TypeScript. It runs Bubblewrap on Linux and Seatbelt on macOS, and adds what a server needs: CPU and memory limits per run, a network allowlist, and a home that holds only the agent's token.
- **A narrow boundary around the sandbox.** `src/sandbox/` takes plain data: the worktree, env, allowed hosts, limits and the command to run. It imports nothing from other sandwright modules, and a lint rule with no suppressions enforces it. The runners' adapter turns a job into that data.
- **Escape tests decide the switch.** The sandbox has its own tests that try to escape: read the home folder, read the `gh` token, write outside the worktree, reach a blocked host, use more than its limits. It replaces the Sandcastle adapter once they pass on both platforms; until then, Sandcastle stays the default.
- **One server, one runtime.** sandwright and its sandbox deploy together on a Linux host, with Node as the only runtime, reached through `agents.helderberto.com` as [ADR 0016](./0016-device-sessions-and-pairing.md) describes.
- **grove and sandwright share a contract, not code.** sandwright writes each run's agent, session id, worktree and status to a run file in its state folder. grove reads it as a session source, so a run that stopped short can be resumed by hand.

The sandbox is the security boundary, so owning it means owning its escapes, and macOS's `sandbox-exec` is deprecated and undocumented. The escape tests run in CI on Linux and macOS as a required check, whenever `src/sandbox/` or `src/runners/` changes. Every push to main releases, so the check before a merge is the check before a release. The module moves to a package of its own, in this repo and released with sandwright, only when a second tool needs it or it's published on its own.

Considered:

| We go with | Instead of | Because |
|---|---|---|
| Our own seams, Sandcastle as one adapter | Calling Sandcastle directly | New agents and sandboxes don't wait on Sandcastle's releases |
| A module inside sandwright, in TypeScript | A separate project, such as a Go CLI | One person maintains it: one language, one repo, one release. Only sandwright runs the sandbox, and the server already runs Node. A module behind the seam can move to its own package if another tool ever needs it |
| Replacing Sandcastle only once the escape tests pass | Switching at once | The sandbox is the security boundary; the switch waits for tests that prove it |
| A file contract with grove | A shared library | The two are in different languages; a file is all grove needs |
| Our own sandbox | Forking Sandcastle | sandwright needs a small part of Sandcastle; the rest is cloud sandboxes and a CLI we don't run |

Note, 2026-12-13: the Sandcastle adapter is gone. The one adapter is `src/runners/sandwright/`, behind the `Sandbox` interface in `src/runners/sandbox-types.ts`.
