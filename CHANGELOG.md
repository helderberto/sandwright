# Changelog

All notable changes to sandwright are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-03

### Added

- `sandwright run` works through a stack of Markdown briefs with Claude Code, several at a time, without permission prompts. Each brief runs in its own sandbox, git worktree and branch, `sandwright/<brief>-<time>`.
- `--sandbox` picks Seatbelt (macOS, the default) or Bubblewrap (Linux). There is no mode without a sandbox.
- `--budget` stops the batch after a time, such as `2h`. Without it, the batch runs until every brief is done.
- `--parallel`, `--iterations`, `--model` and `--repo` set how many briefs run at once, the turns each gets, the model and the target repo.
- `sandwright init` creates `.sandwright/config.json` and an example brief in `.sandwright/briefs/`.
- Machine settings live in `~/.config/sandwright/config.json` and tokens in `~/.config/sandwright/env`. A project's `.sandwright/config.json` sets its setup commands and defaults, and is refused when it holds tokens, env or mounts.
- Your `AGENTS.md`, `CLAUDE.md`, rules and agent-skills plugin load inside the sandbox. `git push` is denied there.
- A summary lists each brief as done, incomplete or failed, with its branch and commits, and macOS shows a notification when the batch ends.

[unreleased]: https://github.com/helderberto/sandwright/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/helderberto/sandwright/releases/tag/v0.1.0
