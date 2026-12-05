// Before every host git command: a repo's config can't make git run a program of its choosing.
export const HOST_GIT_CONFIG: readonly string[] = [
  '-c',
  'core.fsmonitor=false',
  '-c',
  'core.hooksPath=/dev/null',
];

export const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;
