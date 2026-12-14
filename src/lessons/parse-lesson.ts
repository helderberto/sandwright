import { LESSON_TAG } from './constants.ts';

const TAGGED = new RegExp(`<${LESSON_TAG}>([\\s\\S]*?)</${LESSON_TAG}>`, 'g');

// At most one rule: the first line of the last lesson block.
export const parseLesson = (stdout: string): string | null => {
  const block = [...stdout.matchAll(TAGGED)].at(-1)?.[1] ?? '';
  const line = block
    .split('\n')
    .map((each) => each.replace(/^\s*[-*]\s+/, '').trim())
    .find((each) => each !== '');
  return line === undefined || line.toLowerCase() === 'none' ? null : line;
};
