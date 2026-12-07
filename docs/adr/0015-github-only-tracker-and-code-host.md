# GitHub stays the only tracker and code host

sandwright reads tasks from GitHub Issues, and lands them as GitHub pull requests through `gh`, with no tracker or code-host adapter. Sandboxes sit behind adapters, but nothing here asks for a second tracker or host yet. Every project using sandwright is on GitHub, and an adapter with one implementation is abstraction without a second use. Briefs already work on any repo, with no host at all: finished runs merge into the local branch.

Considered: a tracker adapter for Linear, Jira and local `.specs/` tickets, and a code-host adapter for GitLab and Bitbucket. The PR link didn't rule them out, since Linear's and Jira's GitHub integrations link a PR that names the ticket key. No one needed them.

When a project does need one:
- Extract the adapter from `src/issues` first.
- Add local markdown tickets before Linear and Jira.
- Add GitLab, through `glab`, before Bitbucket.
- Keep `--issues`, taking keys such as `ENG-123`.
- Move tickets through the tracker's API, with state names set in config.
- Keep tracker tokens in `~/.config/sandwright/env`, on the host, never in the sandbox.
- Put the ticket key in branch names and PR titles.
