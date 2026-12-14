import { parseEvery, type Chore } from '#/chores';
import { briefName } from '#/job';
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

// A chore's branch is named for its brief's file name, so two briefs may not share one.
const rejectSameName = (chores: readonly Chore[]) => {
  chores.forEach(({ brief }, index) => {
    if (chores.findIndex((other) => briefName(other.brief) === briefName(brief)) !== index) {
      throw new Error(
        `${PROJECT_FILE}: schedules[${index}].brief "${brief}" has the same file name as an earlier chore`,
      );
    }
  });
  return chores;
};

export const parseSchedules = (value: unknown): readonly Chore[] =>
  value === undefined
    ? []
    : rejectSameName(
        requireList({ file: PROJECT_FILE, path: 'schedules', value }).map((item, index) =>
          parseChore({ value: item, index }),
        ),
      );
