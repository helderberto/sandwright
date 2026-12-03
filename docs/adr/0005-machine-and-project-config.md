# Split config between the machine and the project

Each setting has one home, chosen by whose it is.

The machine file `~/.config/sandwright/config.json` holds your setup, such as the skills folder. Secrets stay in `~/.config/sandwright/env`.

The project folder `.sandwright/` is committed, like Sandcastle's `.sandcastle/`. Its `config.json` holds what the repo needs, such as `setup` commands that run in the sandbox before the agent starts. Its `briefs/` holds the default briefs.

Both config files can set run defaults. Precedence is CLI flag, then project, then machine, then built-in.

A project file must never widen access, so a cloned repo cannot pass your tokens or files into a run. It may set plain `env` variables and `copyToWorktree` paths, because some projects can't build without them.

sandwright still refuses a token-looking value, a secret-named env variable, a mount, a path outside the repo and an env file such as `.env`.

It also blanks every key Sandcastle would load from the repo's `.sandcastle/.env`, since Sandcastle fills an empty one from the host's environment.

Updated in v0.3.0: a project may keep its own tokens in `.sandwright/.env`, which `sandwright init` keeps out of git. They win over `~/.config/sandwright/env`, key by key.

The sandbox now comes from the platform, so it rarely needs a setting.
