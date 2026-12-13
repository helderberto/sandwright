import { tightensSuppressions } from '#/shared';
import type { EditInput } from './types.ts';

interface Replacement {
  readonly old_string?: string;
  readonly new_string?: string;
  readonly replace_all?: boolean;
}

// One exact, unique replacement, as the Edit tool makes it. Anything else reads as null.
const replace = ({ text, step }: { text: string | null; step: Replacement }) => {
  const { old_string: from = '', new_string: to = '', replace_all: all = false } = step;
  if (text === null || all || from === '' || text.split(from).length !== 2) {
    return null;
  }
  return text.replace(from, () => to);
};

const result = ({ input, current }: { input: EditInput; current: string }) => {
  if (input.content !== undefined) {
    return input.content;
  }
  const steps = input.edits ?? (input.old_string === undefined ? [] : [input]);
  return steps.length === 0
    ? null
    : steps.reduce<string | null>((text, step) => replace({ text, step }), current);
};

// True when the write or edit leaves a suppressions file that only tightens the one on disk.
// current: the file's text now. Without it the guard can't tell, so the edit stays refused.
export const tightensEdit = ({ input, current }: { input: EditInput; current?: string }) => {
  const after = current === undefined ? null : result({ input, current });
  return (
    after !== null && current !== undefined && tightensSuppressions({ before: current, after })
  );
};
