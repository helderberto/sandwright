import { basename, relative, sep } from 'node:path';
import { findSecret } from '#/shared';
import { REFUSAL } from './constants.ts';
import type { EditInput } from './types.ts';

const ESLINT_DISABLE = /eslint-disable/g;

const count = (text: string) => text.match(ESLINT_DISABLE)?.length ?? 0;

const changes = (input: EditInput) => [
  { before: '', after: input.content ?? '' },
  { before: input.old_string ?? '', after: input.new_string ?? '' },
  ...(input.edits ?? []).map((edit) => ({
    before: edit.old_string ?? '',
    after: edit.new_string ?? '',
  })),
];

export const pathRefusal = ({ path, cwd }: { path: string; cwd: string }) => {
  const name = basename(path);
  if (name === 'CHANGELOG.md') {
    return REFUSAL.changelog;
  }
  if (name === 'eslint-suppressions.json') {
    return REFUSAL.suppressions;
  }
  if (relative(cwd, path).split(sep).includes('.github')) {
    return REFUSAL.github;
  }
  return null;
};

export const checkEdit = ({ input, cwd }: { input: EditInput; cwd: string }) => {
  const byPath = pathRefusal({ path: input.file_path ?? '', cwd });
  if (byPath !== null) {
    return byPath;
  }
  const edits = changes(input);
  if (edits.some(({ before, after }) => count(after) > count(before))) {
    return REFUSAL.eslintDisable;
  }
  if (edits.some(({ after }) => findSecret({ text: after, secrets: [] }))) {
    return REFUSAL.secret;
  }
  return null;
};
