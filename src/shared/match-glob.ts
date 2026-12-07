// Pure, so the dashboard can bundle #/shared: node:path has no browser build.
// Covers **, *, ? and {a,b} on POSIX paths, as node:path matchesGlob does.
// Like it, wildcards skip names that start with a dot.
const TOKEN = /\*\*\/|\*\*|\*|\?|[.+^$()|[\]\\]/g;

const SEGMENT = String.raw`(?!\.)[^/]+`;

const WILDCARDS: Readonly<Record<string, string>> = {
  '**/': `(?:${SEGMENT}/)*`,
  '**': `${SEGMENT}(?:/${SEGMENT})*`,
  '*': '[^/]*',
  '?': '[^/]',
};

const part = ({ glob, atStart }: { glob: string; atStart: boolean }) =>
  glob.replaceAll(TOKEN, (token: string, offset: number) => {
    const wildcard = WILDCARDS[token];
    if (wildcard === undefined) {
      return `\\${token}`;
    }
    const segmentStart = offset === 0 ? atStart : glob[offset - 1] === '/';
    return segmentStart && !token.startsWith('**') ? String.raw`(?!\.)${wildcard}` : wildcard;
  });

const source = (glob: string) =>
  glob
    .split(/(\{[^{}]*\})/)
    .map((piece, index, pieces) => {
      const before = pieces.slice(0, index).join('');
      const atStart = before === '' || before.endsWith('/');
      return piece.startsWith('{')
        ? `(?:${piece
            .slice(1, -1)
            .split(',')
            .map((option) => part({ glob: option, atStart }))
            .join('|')})`
        : part({ glob: piece, atStart });
    })
    .join('');

// path: relative, with forward slashes.
export const matchGlob = ({ path, glob }: { path: string; glob: string }) =>
  new RegExp(`^${source(glob)}$`).test(path);
