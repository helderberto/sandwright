# Split config between the machine and the project

Each setting has one home, chosen by whose it is. The machine file `~/.config/sandwright/config.json` holds your setup, such as the skills folder. Secrets stay in `~/.config/sandwright/env`. The project folder `.sandwright/` is committed, like Sandcastle's `.sandcastle/`. Its `config.json` holds what the repo needs, such as `setup` commands that run in the sandbox before the agent starts. Its `briefs/` holds the default briefs. Both config files can set run defaults. Precedence is CLI flag, then project, then machine, then built-in.

A project file must never widen access. sandwright rejects secrets, env and mounts in it, so a cloned repo cannot pass your tokens or mount your files into a run.
