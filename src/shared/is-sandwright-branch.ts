import { BRANCH_PREFIX } from './constants.ts';

// Each part starts with a letter, digit or underscore, so none is empty, hidden or an option.
const PART = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;

// A branch sandwright made, or could have: under sandwright/, and a name git accepts as it is.
export const isSandwrightBranch = (branch: string) => {
  if (!branch.startsWith(BRANCH_PREFIX)) {
    return false;
  }
  const parts = branch.slice(BRANCH_PREFIX.length).split('/');
  return parts.every((part) => PART.test(part) && !part.includes('..') && !part.endsWith('.lock'));
};
