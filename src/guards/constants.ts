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
    '`.github/` changes are refused at publish. Leave CI as it is: write the change it needs into your final message.',
  suppressions:
    '`eslint-suppressions.json` holds old violations only. Fix what ESLint reports instead.',
  eslintDisable: '`eslint-disable` is not allowed. Fix what ESLint reports instead.',
  secret:
    'The content holds a token-shaped secret. Build fake secrets in tests from parts, such as `["sk", "live", "f".repeat(24)].join("_")`.',
} as const;

// The staged hook's folder in the Claude home.
export const GUARD_DIR = '.sandwright-guard';
