import type { MainChange } from '#/shared';
import { inert } from './checks-prompt.ts';

const FILE_CAP = 20;

const changeLines = ({ pr, title, files }: MainChange) => [
  `- ${inert(title)} (${pr}) changed:`,
  ...files.slice(0, FILE_CAP).map((file) => `  - \`${inert(file)}\``),
  ...(files.length > FILE_CAP ? [`  - and ${files.length - FILE_CAP} more`] : []),
];

// What a run is told on its next pass when pull requests merged into main since the last one.
export const mainChangeLines = (changes: readonly MainChange[]): readonly string[] =>
  changes.length === 0
    ? []
    : [
        'Main moved since you started. These pull requests merged:',
        '',
        ...changes.flatMap(changeLines),
        '',
        'Read what changed there before your checks, and adapt if your change touches or calls it.',
        '',
      ];
