import { parseDuration } from '#/plan';
import { MACHINE_FILE } from './constants.ts';
import { asRecord, parseCount, parseString, rejectUnknownKeys } from './parse-fields.ts';
import type { WatchedProject } from './types.ts';

const PROJECT_KEYS = ['repo', 'dailyBudget', 'parallel'] as const;

const parseProject = ({ value, path }: { value: unknown; path: string }): WatchedProject => {
  const raw = asRecord({ file: MACHINE_FILE, path, value });
  rejectUnknownKeys({ file: MACHINE_FILE, raw, allowed: PROJECT_KEYS });
  const budget = raw.dailyBudget;
  return {
    repo: parseString({ file: MACHINE_FILE, path: `${path}.repo`, value: raw.repo }),
    dailyBudgetMs:
      budget === undefined
        ? null
        : parseDuration(
            parseString({ file: MACHINE_FILE, path: `${path}.dailyBudget`, value: budget }),
          ),
    parallel:
      raw.parallel === undefined
        ? null
        : parseCount({ file: MACHINE_FILE, path: `${path}.parallel`, value: raw.parallel }),
  };
};

// The projects sandwright watch covers. Only the machine file lists them.
export const parseProjects = (value: unknown): readonly WatchedProject[] => {
  if (!Array.isArray(value)) {
    throw new Error(`${MACHINE_FILE}: projects must be a list`);
  }
  return value.map((item: unknown, i) => parseProject({ value: item, path: `projects[${i}]` }));
};
