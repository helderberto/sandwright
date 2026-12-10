# Contributing

sandwright is built for my own setup first, but fixes and ideas are welcome. This page gets you from a clone to a merged pull request.

## Set up

```bash
git clone git@github.com:helderberto/sandwright.git
cd sandwright
asdf install            # Node and pnpm, as pinned in .tool-versions
pnpm install --frozen-lockfile
pnpm hooks:install   # format and lint on commit, tests before push
pnpm test
```

[Commands](./docs/commands.md) lists every script and git hook.

## Make a change

1. **Open an issue first** for anything bigger than a small fix, so we agree on the change before you build it.
2. **Read [AGENTS.md](./AGENTS.md).** It holds the conventions every change follows, and coding agents read it too.
3. **Write the test first.** Watch it fail, then make it pass.
4. **Add a changelog entry** for anything a user would notice, in its own file: `changes/<issue or branch>-<section>.md`, such as `changes/41-fixed.md`. Write it for that user, in the section that fits: the section picks the next version. The release moves it into [CHANGELOG.md](./CHANGELOG.md).
5. **Update the docs** the change touches. A decision that's hard to reverse gets an ADR in [docs/adr/](./docs/adr/).
6. **Commit** in [conventional commits](https://www.conventionalcommits.org).
7. **Open a pull request.** The template has a short checklist, and [CI](./docs/ci.md) runs the same checks as the hooks, on macOS and Linux.

Prefer to let sandwright build it? See [Build sandwright with sandwright](./docs/build-sandwright-with-sandwright.md).

## Changes that touch the sandbox

sandwright's safety comes from what the agent can't reach.

So a change that lets something new into the sandbox, such as a file, a token or a mount, says what and why in its pull request. It usually needs an ADR too.

[What reaches the sandbox](./docs/architecture.md#what-reaches-the-sandbox) shows what gets in today.

## Releases

You don't cut them. A merge to main releases whatever `changes/` and `[Unreleased]` list: see [CI and releases](./docs/ci.md).

## Security problems

Don't open a public issue. [Report it privately](https://github.com/helderberto/sandwright/security/advisories/new) instead. [SECURITY.md](./SECURITY.md) says what counts.
