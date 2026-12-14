import { DEFAULT_SETTINGS } from '#/shared';
import { parseBoolean, parseString } from './parse-fields.ts';
import type { SettingDef } from './settings-schema.ts';

const parseRepoPath = ({ file, path, value }: { file: string; path: string; value: unknown }) => {
  const text = parseString({ file, path, value });
  if (text.startsWith('/') || text.split('/').includes('..')) {
    throw new Error(`${file}: ${path} must be a path inside the repo, such as AGENTS.md`);
  }
  return text;
};

export const LESSONS_SETTINGS: readonly SettingDef[] = [
  {
    key: 'lessons.enabled',
    kind: 'flag',
    default: DEFAULT_SETTINGS.lessons.enabled,
    description:
      'After a revert, a review rework or an owner commit on a run, propose one rule for the instructions file as a pull request',
    parse: ({ file, path, value }) => parseBoolean({ file, path, value }),
  },
  {
    key: 'lessons.file',
    kind: 'text',
    default: DEFAULT_SETTINGS.lessons.file,
    description:
      'The instructions file lessons are proposed to, such as `AGENTS.md` or `CLAUDE.md`',
    parse: parseRepoPath,
  },
];
