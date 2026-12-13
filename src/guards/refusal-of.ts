import type { GuardedChange } from '#/merge';
import { REFUSAL } from './constants.ts';

// The message the edit hook gives for the same change, so a pass is refused in the same words.
export const refusalOf = ({ kind }: GuardedChange) => {
  switch (kind) {
    case 'ci':
      return REFUSAL.github;
    case 'changelog':
      return REFUSAL.changelog;
    case 'suppressions':
      return REFUSAL.suppressions;
    case 'checks':
    case 'script':
      return REFUSAL.checks;
  }
};
