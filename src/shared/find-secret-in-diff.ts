import { findSecret } from './find-secret.ts';

interface Scan {
  readonly file: string;
  readonly line: number;
  readonly found: { file: string; line: number } | null;
}

const HUNK_START = /^@@ -\S+ \+(\d+)/;

const scanLine =
  ({ secrets }: { secrets: readonly string[] }) =>
  (state: Scan, text: string) => {
    if (state.found !== null) {
      return state;
    }
    if (text.startsWith('+++ ')) {
      return { ...state, file: text.replace(/^\+\+\+ (b\/)?/, '') };
    }
    const hunk = HUNK_START.exec(text);
    if (hunk !== null) {
      return { ...state, line: Number(hunk[1]) };
    }
    if (text.startsWith('+')) {
      const found = findSecret({ text: text.slice(1), secrets })
        ? { file: state.file, line: state.line }
        : null;
      return { ...state, line: state.line + 1, found };
    }
    if (text.startsWith(' ')) {
      return { ...state, line: state.line + 1 };
    }
    return state;
  };

// The first line a diff adds that looks like a secret. Never the text, so callers can't print it.
export const findSecretInDiff = ({ diff, secrets }: { diff: string; secrets: readonly string[] }) =>
  diff.split('\n').reduce<Scan>(scanLine({ secrets }), { file: '', line: 0, found: null }).found;
