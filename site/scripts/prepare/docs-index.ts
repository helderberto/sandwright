export interface IndexEntry {
  readonly page: string;
  readonly label: string;
  readonly about: string;
}

const GUIDE_ROW = /^\|\s*\d+\s*\|\s*\[([^\]]+)\]\(\.\/([^)#]+)\.md\)\s*\|\s*(.+?)\s*\|$/;
const BUILT_ITEM = /^-\s*\[([^\]]+)\]\(\.\/([^)#]+)\.md\):\s*(.+)$/;

const section = (source: string, heading: string): readonly string[] => {
  const lines = source.split('\n');
  const start = lines.findIndex((line) => line === `## ${heading}`);
  if (start === -1) {
    return [];
  }
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  return end === -1 ? rest : rest.slice(0, end);
};

const plain = (text: string): string =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .trim();

const entries = (lines: readonly string[], pattern: RegExp): readonly IndexEntry[] =>
  lines.flatMap((line) => {
    const [, label, page, about] = pattern.exec(line) ?? [];
    return label === undefined || page === undefined || about === undefined
      ? []
      : [{ page, label: plain(label), about: plain(about) }];
  });

export const parseIndex = (
  source: string,
): { readonly guides: readonly IndexEntry[]; readonly built: readonly IndexEntry[] } => ({
  guides: entries(section(source, 'Guides'), GUIDE_ROW),
  built: entries(section(source, "How it's built"), BUILT_ITEM),
});
