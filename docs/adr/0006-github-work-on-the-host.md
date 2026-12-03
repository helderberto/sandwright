# Read issues and publish runs on the host

`sandwright run --issues` reads GitHub issues, pushes branches and opens draft pull requests on the host, with the user's own `gh` login. The agent needs no GitHub token.

The agent gets the issue and its spec as prompt values, which Sandcastle never runs as shell.

A branch that changes `.github/` is never pushed for you: once pushed, its workflows could run with the repo's secrets. Neither is one that adds a token-shaped string or one of the agent's own tokens, so a pushed branch can't leak what the sandbox held.

Considered: the agent pushes and opens the pull request itself, as corpore's Sandcastle prompt does. That puts a token that can write to the repo inside a sandbox whose network is open.
