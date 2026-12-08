import { stripVTControlCharacters } from 'node:util';

const LINE_BREAKS = /[\t\n]/g;

// C0 controls, DEL and C1 controls.
const isControl = (char: string) => {
  const code = char.codePointAt(0) ?? 0;
  return code < 0x20 || (code >= 0x7f && code <= 0x9f);
};

// Agent text is shown as text: it must never move the cursor or change the terminal.
export const stripControl = (text: string): string =>
  [...stripVTControlCharacters(text).replaceAll(LINE_BREAKS, ' ')]
    .filter((char) => !isControl(char))
    .join('');
