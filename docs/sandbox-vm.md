# VM mode on macOS

Seatbelt, the macOS sandbox, has no network of its own. A run can't listen on loopback without being able to reach every service on your Mac, so Seatbelt allows no bind at all. Tests that start a local server, such as Gradle and Maven test workers, supertest, pytest servers and Go's `httptest`, fail there.

VM mode runs the same Bubblewrap sandbox as a Linux server, inside a Linux VM that [Lima](https://lima-vm.io) manages. Each run gets its own network namespace in the VM, so it can start and call servers on its own loopback, and the Mac's loopback stays out of reach. Seatbelt stays the default. VM mode is opt-in. [ADR 0021](./adr/0021-lima-hosted-bubblewrap-on-macos.md) has the reasons.

```mermaid
flowchart LR
  Run["sandwright, on the Mac"] -->|"one ssh connection per command"| VM["Lima VM sandwright"]
  Run -->|"proxy and host-port sockets, forwarded"| VM
  VM --> Jail["Bubblewrap jail, own network"]
  Jail --> Cmd["setup, checks, agent"]
  Mount["~/.cache/sandwright/vm and your repos' folder, mounted"] --- VM
```

## Turn it on

Two settings must agree, so a cloned repo can't switch it on alone:

- The machine file, `~/.config/sandwright/config.json`, sets `sandbox.vm`. `true` lets a project ask. `"always"` runs every project on this machine in the VM.
- The project file, `.sandwright/config.json`, sets `sandbox.vm` to `true` to ask.

```json
{ "sandbox": { "kind": "sandwright", "vm": true } }
```

```json
{ "sandbox": { "vm": true, "hostPorts": [5432] } }
```

A project that asks when the machine file doesn't allow it runs in Seatbelt. The run's log says so once, and `sandwright doctor` warns. On Linux both settings change nothing: Bubblewrap already runs on the host.

A run that picks VM mode never falls back to Seatbelt, or to no sandbox. When the VM can't run it, the run stops with the fix.

`sandwright init` offers `sandbox.vm` when the repo uses Gradle, Maven or supertest. `sandwright doctor` warns about the same repos when VM mode is off.

## Set up the VM

You need macOS on Apple silicon or Intel, and Lima: `brew install lima`.

```sh
mkdir -p ~/.cache/sandwright/vm
limactl create --name=sandwright --tty=false \
  --mount-only "$HOME/.cache/sandwright/vm:w" \
  --mount-only "$HOME/workspace:w" \
  template:debian-13
limactl start sandwright
limactl shell sandwright sudo apt-get update
limactl shell sandwright sudo apt-get install -y --no-install-recommends bubblewrap nodejs git ca-certificates
```

Replace `$HOME/workspace` with the folder that holds your repos. Use Debian. Ubuntu 24.04 and later block the unprivileged user namespaces Bubblewrap needs, unless you add an AppArmor profile.

Then run `sandwright doctor`. Its "VM sandbox" check fails with the fix for each gap: `limactl` missing, the VM not created or stopped (the check says which), `bwrap` or `node` missing in it, or a missing mount.

The VM keeps running between runs. When it's stopped, such as after a reboot, a run starts it with `limactl start sandwright` before setup and goes on. If the start fails, the run stops with the error "the VM \"sandwright\" is not running", the reason, and the fix `limactl start sandwright`. Starting changes no VM settings, so the network and mounts stay as you created them. `sandwright doctor` only reports the state: running, stopped or missing. It never starts the VM.

## What is mounted

Only what you name with `--mount-only`. Lima's own default mounts your whole home, read-only. `--mount-only` replaces that list, so your home is not in the VM. Check with `limactl list --json sandwright`.

| Mount | Why | Access |
|---|---|---|
| `~/.cache/sandwright/vm` | each box's private home, tmp and bin, and its scripts | read and write |
| the folder that holds your repos | the worktree and `.git` of each run | read and write |

Each mount appears in the VM at the same path as on the Mac, so a path in a run means the same thing on both sides. Whatever sits in a mounted folder is visible to the VM user, but a run sees only what the jail binds into it: its worktree, the parts of `.git` a commit needs, its private home, and the read-only paths a run names. [Sandbox and safety](./sandbox-and-safety.md#the-sandwright-sandbox) lists them. A repo outside every mount fails the run with the fix, and `doctor` fails in the project check.

A read-only path a run names that the VM doesn't mount is skipped. These are the Mac's toolchains, such as `/opt/homebrew/bin`, the asdf installs or the agent program under your home. They are Mac binaries, so they would not run in Linux anyway.

## What the box has

The VM's own image provides the toolchain: `node`, `git` and whatever your project builds with. A run reads the VM's `/usr`, so install tools there: `limactl shell sandwright sudo apt-get install -y default-jdk-headless`. Tools the VM image doesn't carry stay out of the box.

- **The agent's program must exist in the VM.** Install a Linux build of your agent CLI in `/usr/local/bin` of the VM. The Mac's copy isn't used.
- **Config in `/etc` stays out.** The box binds only the parts of `/etc` that tools need. A toolchain that keeps its own config there, as Debian's JDK does with `/etc/java-*`, fails to start. Copy the config into the toolchain's own folder, such as the JDK's `conf`, so the image is self-contained.
- **Setup still has the network.** Install dependencies in `setup`: setup reaches public hosts through the proxy, as on Linux. Checks and the agent reach only the allowlist.
- **Run limits hold per run.** `cpuQuota` and `memoryMax` become a systemd scope inside the VM, as on a Linux host. A run over its memory limit ends with the `memory` reason. The VM's own CPUs and memory cap them all: set `--cpus` and `--memory` when you create it. `sandwright doctor` warns when the VM has no systemd user manager.

## What stays the same

It is the Linux sandbox, so the guarantees are the Linux ones.

- **Network:** the run has no network of its own. Setup, checks and the agent reach the proxy only, and the allowlist and observe mode work as on Linux. The proxy runs on the Mac and reaches the box through an ssh socket forward.
- **Host ports:** a port opens only when the project and the machine file both list it, as on Linux. The box sees it at the same number on its own loopback. Nothing else of the Mac's loopback is reachable, the dashboard's port included: the box's loopback is the VM's, not the Mac's.
- **Secrets and `.git`:** the same refusals as on Linux. No home, SSH key or `gh` token is mounted, and the control files of `.git` are read-only. A run's env is written to a file only you can read in the mounted folder, deleted as the command starts, so it shows in no process list.
- **Processes:** a command that ends, is aborted or times out ends everything in the VM. If sandwright is killed, a watcher in the VM notices the host's heartbeat file stop within 10 seconds and kills the command's process group.

```mermaid
sequenceDiagram
  participant S as sandwright (Mac)
  participant V as VM (sshd)
  participant J as Bubblewrap jail
  S->>S: write run script and env to the mounted folder, start heartbeat
  S->>V: ssh with socket forwards for the proxy and host ports
  V->>V: run script: delete itself, start watcher
  V->>J: bwrap, in a systemd scope when limits are set
  J-->>S: stdout, stderr and exit code, over ssh
  S->>S: stop heartbeat, remove script
```

## Limits

- **A VM shares one kernel with every box in it.** Boxes are separate Bubblewrap jails in one VM, as on a Linux server. A kernel bug is still an escape inside the VM. It is then an escape into the VM, not into macOS, but the VM mounts your repos' folder for writing, so keep that folder to the repos you run.
- **The VM user has `sudo`.** Lima's default. A run can't reach it, since the jail has no setuid and no access to the VM's login, but anything that runs in the VM outside a jail can.
- **Each command costs about a second** for the ssh connection, on top of the jail's own start.
- **One VM at a time.** The VM is named `sandwright`, and parallel runs share it.
- **A later option is a VM per run.** Apple's `container` CLI, and a Firecracker microVM on Linux, give each run its own kernel. See the ADR.

## Test it

`pnpm test:escape` includes the VM tests, and skips them when `limactl` or the VM isn't there. `pnpm test:escape:vm` runs the whole escape suite against VM mode, with the Linux expectations. See [Sandbox escape tests](./sandbox-and-safety.md#sandbox-escape-tests) and [CI](./ci.md#escape-tests).

---

Previous: [Sandbox and safety](./sandbox-and-safety.md)
