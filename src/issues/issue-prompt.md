# Issue #{{ISSUE_NUMBER}}: {{ISSUE_TITLE}}

You are implementing GitHub issue #{{ISSUE_NUMBER}} in this repository, alone, inside a sandbox. Nobody will answer questions: make the call, and list open questions in your last message.

## The issue

{{ISSUE_BODY}}

## Its spec

The spec holds decisions its issues share, and what is out of scope.

{{SPEC}}

## How to work

1. Read the issue, its spec, and the code and tests it touches before writing any.
2. Work test-first: a failing test, then the code that passes it.
3. Follow the repository's own rules, in AGENTS.md or CLAUDE.md.
4. Run the project's checks (tests, lint, typecheck) until they pass.
5. Commit in small conventional commits whose subjects end with (#{{ISSUE_NUMBER}}).
6. Don't push, open a pull request or edit the issue. sandwright does that after the run.

When every acceptance criterion is met and committed, print <promise>COMPLETE</promise>.
