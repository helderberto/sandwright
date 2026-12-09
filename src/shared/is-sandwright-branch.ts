// Each part starts with a letter, digit or underscore, so none is empty, hidden or an option.
const PART = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;

const isPart = (part: string) => PART.test(part) && !part.includes('..') && !part.endsWith('.lock');

// A prefix ends in a slash and holds parts git accepts as they are.
export const isBranchPrefix = (prefix: string) =>
  prefix.endsWith('/') && prefix.slice(0, -1).split('/').every(isPart);

// A branch sandwright made, or could have: under the prefix, and a name git accepts as it is.
export const isSandwrightBranch = ({ branch, prefix }: { branch: string; prefix: string }) =>
  branch.startsWith(prefix) && branch.slice(prefix.length).split('/').every(isPart);
