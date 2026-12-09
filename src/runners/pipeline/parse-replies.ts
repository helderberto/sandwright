import type { Reply } from '#/shared';

export const REPLIES_TAG = 'replies';

const TAGGED = new RegExp(`<${REPLIES_TAG}>([\\s\\S]*?)</${REPLIES_TAG}>`, 'g');
const LINE = /^(\d+):\s*(fixed|reply:\s*(.+))$/;

const parseLine = (line: string): Reply | null => {
  const match = LINE.exec(line.trim());
  if (match === null) {
    return null;
  }
  const [, finding = '', answer = '', text] = match;
  return answer === 'fixed'
    ? { finding: Number(finding), fixed: true, text: '' }
    : { finding: Number(finding), fixed: false, text: (text ?? '').trim() };
};

// The author's answers to the review comments, from the last <replies> block, one per line.
export const parseReplies = (stdout: string): readonly Reply[] => {
  const last = [...stdout.matchAll(TAGGED)].at(-1)?.[1] ?? '';
  return last
    .split('\n')
    .map(parseLine)
    .filter((reply) => reply !== null);
};
