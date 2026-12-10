# Run Bubblewrap in a Lima VM on macOS, for tests that start servers

Seatbelt has no network namespace. Letting a run listen on loopback would let it reach every service on the Mac, so Seatbelt allows no bind, and tests that start a local server fail on macOS. Bubblewrap gives each run its own network, so those tests pass on Linux, and [ADR 0018](./0018-own-agent-and-sandbox-layers.md) already makes Bubblewrap the sandbox the escape suite judges.

So on macOS a project can opt in to run its boxes in a Linux VM, with the same Bubblewrap backend as a server:

- **Lima hosts the VM.** It is a Homebrew package, uses Apple's Virtualization framework, mounts host folders into the VM, and gives a stable ssh entry. One VM, named `sandwright`, serves every run.
- **One sandbox path.** `src/sandbox` builds the same Bubblewrap arguments and runs them through `ssh` into the VM. Only `src/sandbox` knows about Lima. The proxy and host-port sockets cross over as ssh socket forwards. The Linux escape suite runs against it.
- **Opt-in from both files.** The machine file's `sandbox.vm` is the ceiling: `true` lets a project ask, `"always"` covers every project. A cloned repo can't switch it on alone. A run in VM mode never falls back to Seatbelt or to no sandbox: `doctor` and the run both stop with the fix.
- **Narrow mounts.** The VM mounts only a folder for the boxes' private files and the folder that holds your repos. Lima's default mount of the home is replaced.
- **The image is the toolchain.** The VM carries `bwrap`, `node` and what a project builds with, set up once by hand. Mac binaries are skipped.

The VM shares one kernel across every box in it, as a Linux server does, so this adds no kernel boundary between runs. It adds one between runs and macOS.

Later options, kept open by the same sandbox seam: Apple's `container` CLI, one lightweight VM per run, for a kernel per run on macOS; and a Firecracker microVM on Linux hosts with `/dev/kvm`. Both are the answer to repos strangers can write to, which this decision doesn't claim to solve.

Considered:

| We go with | Instead of | Because |
|---|---|---|
| Bubblewrap in a Lima VM | Allowing loopback binds in Seatbelt | Seatbelt can't tell the run's loopback from the Mac's, so a bind would open every local service |
| Bubblewrap in a Lima VM | Apple's `container`, a VM per run | It reuses the sandbox and the escape suite we have, with no new adapter. A VM per run needs a new adapter and its own escape work |
| Bubblewrap in a Lima VM | Docker or Colima | The jail is Bubblewrap, not a container, and the escape tests already refuse container-engine sockets |
| One shared VM | A VM per run | A VM per run costs seconds and gigabytes per run. One VM starts a run in about a second |
| ssh into the VM, one connection per command | `limactl shell` | Each command needs its own socket forwards, which `limactl shell` doesn't offer |
| `sandbox.vm` in both files | A project-only switch | A cloned repo must not choose how much of your machine it touches |
