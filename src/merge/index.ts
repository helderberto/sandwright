export { changedFiles } from './changed-files.ts';
export { checkBranch } from './check-branch.ts';
export { mergeIntoHead } from './merge-into-head.ts';
export { fetchDefault } from './fetch-default.ts';
export { compareWithBase, readBaseState } from './read-base-state.ts';
export { readDefaultHead } from './read-default-head.ts';
export { catchUpWithMain } from './catch-up-with-main.ts';
export { updateWithMain } from './update-with-main.ts';
export type { BaseState, FailedCommand, MainMoved, UpdateSession } from './types.ts';
