// From `git rev-parse --local-env-vars`. A git hook sets some of them, and a test's git would act on that repo.
const REPO_GIT_ENV = [
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_CONFIG',
  'GIT_CONFIG_PARAMETERS',
  'GIT_CONFIG_COUNT',
  'GIT_OBJECT_DIRECTORY',
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_IMPLICIT_WORK_TREE',
  'GIT_GRAFT_FILE',
  'GIT_INDEX_FILE',
  'GIT_NO_REPLACE_OBJECTS',
  'GIT_REPLACE_REF_BASE',
  'GIT_PREFIX',
  'GIT_SHALLOW_FILE',
  'GIT_COMMON_DIR',
] as const;

export const repoGitEnvKeys = (env: Readonly<Record<string, string | undefined>>) =>
  REPO_GIT_ENV.filter((key) => env[key] !== undefined);

const isRepoGitEnvKey = (key: string) => (REPO_GIT_ENV as readonly string[]).includes(key);

export const withoutRepoGitEnv = (env: Readonly<Record<string, string | undefined>>) =>
  Object.fromEntries(Object.entries(env).filter(([key]) => !isRepoGitEnvKey(key)));
