// Each refusal names its rule and the route to take instead.
export const REFUSAL = {
  noVerify: '`--no-verify` skips the git hooks. Fix what they report, then commit again.',
  gitPush:
    '`git push` is blocked. Commit your work: sandwright publishes the branch after the run.',
  gh: '`gh` is blocked: nothing in the sandbox talks to GitHub. sandwright publishes after the run.',
  rmRf: '`rm -rf` outside the worktree is blocked. Delete only paths inside the worktree.',
  changelog:
    '`CHANGELOG.md` is written at release. Write `changes/<issue>-<section>.md` with the entry instead.',
  github:
    '`.github/` changes are refused at publish. Leave CI as it is. End your final message with the exact change in a `<proposal>` block, for a person to apply.',
  checks:
    'This file defines the checks your work must pass, so a change to it is refused at publish. Leave it as it is. If the task needs it changed, end your final message with the exact change in a `<proposal>` block, for a person to apply.',
  suppressions:
    '`eslint-suppressions.json` holds old violations only. Fix what ESLint reports instead. Deleting an entry or lowering a count is allowed, through Edit or Write.',
  eslintDisable: '`eslint-disable` is not allowed. Fix what ESLint reports instead.',
  secret:
    'The content holds a token-shaped secret. Build fake secrets in tests from parts, such as `["sk", "live", "f".repeat(24)].join("_")`.',
} as const;

// The paths the guard refuses an agent's edit to, whatever the task asks.
export const GUARDED_PATHS = ['.github/', 'CHANGELOG.md', 'eslint-suppressions.json'] as const;

// Worked out per repo by checkGuard in #/shared, so prompts describe them instead of listing them.
export const GUARDED_CHECKS =
  'The files that define the checks: `.sandwright/config.json`, `.sandwright/policy.json`, the configs of the tools the checks run, such as `vitest.config.*` or `tsconfig*.json`, the `checkGuard` entries in that config, and the `package.json` scripts the checks run. Tests are not guarded.';

// The staged hook's folder in the Claude home.
export const GUARD_DIR = '.sandwright-guard';
