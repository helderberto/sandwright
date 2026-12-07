// Set by a git hook or a parent git, they point every git a check runs at another repo (#72).
// GIT_CONFIG_* stays: it carries sandwright's no-push guardrail.
const GIT_REPO_VARS = new Set([
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_IMPLICIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_PREFIX',
]);

export const withoutGitVars = (env: Readonly<Record<string, string | undefined>>) =>
  Object.fromEntries(Object.entries(env).filter(([key]) => !GIT_REPO_VARS.has(key)));
