import { StringDecoder } from 'node:string_decoder';

export interface LineReader {
  readonly push: (chunk: Buffer) => void;
  readonly end: () => void;
}

const withoutCarriageReturn = (line: string) => (line.endsWith('\r') ? line.slice(0, -1) : line);

// Decodes UTF-8 across chunk edges and splits on `\n` alone, unlike readline.
export const createLineReader = ({
  onText,
  onLine,
}: {
  onText: (text: string) => void;
  onLine?: (line: string) => void;
}): LineReader => {
  const decoder = new StringDecoder('utf8');
  const state = { pending: '' };
  const take = (text: string) => {
    onText(text);
    const parts = `${state.pending}${text}`.split('\n');
    state.pending = parts.pop() ?? '';
    parts.forEach((line) => onLine?.(withoutCarriageReturn(line)));
  };
  return {
    push: (chunk) => take(decoder.write(chunk)),
    end: () => {
      take(decoder.end());
      if (state.pending !== '') {
        onLine?.(withoutCarriageReturn(state.pending));
        state.pending = '';
      }
    },
  };
};
