# Keep sandwright in its own repo, apart from agent-skills

agent-skills is Markdown plus bash, with no runtime dependencies, and installs into many agents. sandwright needs Node, Sandcastle and a lockfile, and works only with Claude Code.

Keeping them apart keeps agent-skills portable, and lets each release at its own pace.
