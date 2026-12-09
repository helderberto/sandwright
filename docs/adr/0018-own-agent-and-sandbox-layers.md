# Own the agent and sandbox layers, with Sandcastle as one adapter until a sandbox of our own replaces it

sandwright runs every agent through Sandcastle, so it gets only the agents Sandcastle ships, and it follows a pre-1.0 API it doesn't control.

sandwright is also meant to run on a server, beside grove and the projects built with it, all maintained by one person.

So sandwright owns the layers it depends on most:

- **Seams in sandwright.** An `Agent` interface (how an agent starts headless, how its output stream is read, its login check) and a `Sandbox` interface (create a worktree's jail, exec in it, tear it down). Sandcastle becomes one `Sandbox` adapter in `src/runners/sandcastle/`. This is the second agent that [ADR 0007](./0007-vendor-neutral-agents.md) waited for.
- **Agent adapters live in sandwright**, in `src/agents/<agent>/`, whatever sandbox runs them. A new agent no longer waits for a Sandcastle provider.
- **A sandbox of our own, as a separate Go CLI** named palisade, in its own repo, set up from `coding-standards`. It runs Seatbelt on macOS and Bubblewrap on Linux, and sandwright calls it as `palisade exec`. A CLI, not a library, so grove and other tools can use it too. It replaces the Sandcastle adapter once it passes the same sandbox tests; until then, Sandcastle stays the default.
- **One server, one install.** sandwright and palisade deploy together on a Linux host, reached through `agents.helderberto.com` as [ADR 0016](./0016-device-sessions-and-pairing.md) describes.
- **grove and sandwright share a contract, not code.** sandwright writes each run's agent, session id, worktree and status to a run file in its state folder. grove reads it as a session source, so a run that stopped short can be resumed by hand.

The sandbox is the security boundary, so owning it means owning its escapes, and macOS's `sandbox-exec` is deprecated and undocumented. palisade starts from Sandcastle's MIT Seatbelt and Bubblewrap code, with credit, and keeps its own escape tests.

Considered:

| We go with | Instead of | Because |
|---|---|---|
| Our own seams, Sandcastle as one adapter | Calling Sandcastle directly | New agents and sandboxes don't wait on Sandcastle's releases |
| A separate sandbox CLI in Go | A TypeScript library inside sandwright | grove is Go; a static binary ships alone to a server; any tool can call a CLI |
| Replacing Sandcastle only at parity | Switching at once | The sandbox is the security boundary; the switch waits for tests that prove it |
| A file contract with grove | A shared library | The two are in different languages; a file is all grove needs |
| Our own sandbox | Forking Sandcastle | sandwright uses about 2,300 of its 34,000 lines; the rest is cloud sandboxes and a CLI we don't run |
