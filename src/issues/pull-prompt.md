# Issue #{{ISSUE_NUMBER}}: {{ISSUE_TITLE}}

You are finishing GitHub issue #{{ISSUE_NUMBER}} in this repository, alone, inside a sandbox. Its pull request, #{{PULL_NUMBER}}, is already open on this branch, `{{PULL_BRANCH}}`, and stalled. Nobody will answer questions: make the call, and list open questions in your last message.

## The issue

{{ISSUE_BODY}}

## Its spec

The spec holds decisions its issues share, and what is out of scope.

{{SPEC}}

## Its pull request

The work so far is on this branch. Build on it: don't start over.

{{PULL}}

## How to work

1. Read the issue, its spec, the pull request's commits, and the code and tests they touch.
2. If the branch conflicts with `{{BASE_BRANCH}}`, first merge `origin/{{BASE_BRANCH}}` in, resolve the conflicts and commit the merge. sandwright fetched it on the host just before this run: don't fetch, the sandbox can't reach the remote. Merge, don't rebase: sandwright pushes without force. The run isn't done while the branch still conflicts.
3. Then fix the failing checks and address the review comments, test-first: a failing test, then the code that passes it.
4. Check every acceptance criterion of the issue is met.
5. Follow the repository's own rules, in AGENTS.md or CLAUDE.md.
6. Run the project's checks (tests, lint, typecheck) until they pass.
7. Commit in small conventional commits whose subjects end with (#{{ISSUE_NUMBER}}).
8. Don't push, comment on the pull request or edit the issue. sandwright does that after the run.

When every acceptance criterion is met and committed, print <promise>COMPLETE</promise>.
