import { findSecret } from '#/shared';
import { SECTION_LIMIT, TRIMMED, WITHHELD } from './constants.ts';

const trimmed = (text: string) =>
  text.length <= SECTION_LIMIT
    ? text
    : `${text.slice(0, SECTION_LIMIT - TRIMMED.length).trimEnd()}${TRIMMED}`;

// Agent text for GitHub: a line that looks like a secret is withheld, and the whole is trimmed.
// Backticks are swapped, so the text can't close the block it is shown in.
export const safeText = ({ text, secrets }: { text: string; secrets: readonly string[] }) =>
  trimmed(
    text
      .split('\n')
      .map((line) => (findSecret({ text: line, secrets }) ? WITHHELD : line))
      .join('\n')
      .replaceAll('`', 'ʼ')
      .trim(),
  );
