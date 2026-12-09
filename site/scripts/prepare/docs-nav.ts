export interface NavLink {
  readonly page: string;
  readonly label: string;
}

export interface NavGroup {
  readonly heading: string;
  readonly links: readonly NavLink[];
}

const GUIDE_ROW = /^\|\s*\d+\s*\|\s*\[([^\]]+)\]\(\.\/([^)#]+)\.md\)/;
const BUILT_ITEM = /^-\s*\[([^\]]+)\]\(\.\/([^)#]+)\.md\)/;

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

const linksOf = (lines: readonly string[], pattern: RegExp): readonly NavLink[] =>
  lines.flatMap((line) => {
    const match = pattern.exec(line);
    return match?.[1] !== undefined && match[2] !== undefined
      ? [{ label: match[1].replace(/`/g, ''), page: match[2] }]
      : [];
  });

export const buildNav = (
  indexSource: string,
  decisions: readonly NavLink[],
): readonly NavGroup[] => [
  { heading: 'Guides', links: linksOf(section(indexSource, 'Guides'), GUIDE_ROW) },
  {
    heading: 'How it is built',
    links: linksOf(section(indexSource, "How it's built"), BUILT_ITEM),
  },
  { heading: 'Decisions', links: decisions },
];
