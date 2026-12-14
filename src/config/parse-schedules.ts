import { parseEvery, type Chore } from '#/chores';
import { PROJECT_FILE } from './constants.ts';
import {
  asRecord,
  isInsideRepo,
  parseString,
  rejectUnknownKeys,
  requireList,
} from './parse-fields.ts';

const parseChore = ({ value, index }: { value: unknown; index: number }): Chore => {
  const path = `schedules[${index}]`;
  const raw = asRecord({ file: PROJECT_FILE, path, value });
  rejectUnknownKeys({ file: PROJECT_FILE, raw, allowed: ['every', 'brief'] });
  const every = parseString({ file: PROJECT_FILE, path: `${path}.every`, value: raw.every });
  const brief = parseString({ file: PROJECT_FILE, path: `${path}.brief`, value: raw.brief });
  try {
    parseEvery(every);
  } catch (error) {
    throw new Error(`${PROJECT_FILE}: ${path}.every ${(error as Error).message}`, { cause: error });
  }
  if (!isInsideRepo(brief)) {
    throw new Error(
      `${PROJECT_FILE}: ${path}.brief must be a path inside the repo, got "${brief}"`,
    );
  }
  return { every, brief };
};

export const parseSchedules = (value: unknown): readonly Chore[] =>
  value === undefined
    ? []
    : requireList({ file: PROJECT_FILE, path: 'schedules', value }).map((item, index) =>
        parseChore({ value: item, index }),
      );
