import { basename, relative, sep } from 'node:path';
import { findSecret, isGuardedPath, SUPPRESSIONS_FILE } from '#/shared';
import { REFUSAL } from './constants.ts';
import { tightensEdit } from './tightens-edit.ts';
import type { EditInput, GuardContext, PathInput } from './types.ts';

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

export const pathRefusal = ({ path, cwd, checkPaths = [], tightening = false }: PathInput) => {
  const name = basename(path);
  if (name === 'CHANGELOG.md') {
    return REFUSAL.changelog;
  }
  if (name === SUPPRESSIONS_FILE && !tightening) {
    return REFUSAL.suppressions;
  }
  if (relative(cwd, path).split(sep).includes('.github')) {
    return REFUSAL.github;
  }
  if (isGuardedPath({ path: relative(cwd, path).split(sep).join('/'), paths: checkPaths })) {
    return REFUSAL.checks;
  }
  return null;
};

export const checkEdit = ({
  input,
  cwd,
  checkPaths,
  current,
}: { input: EditInput } & GuardContext) => {
  const path = input.file_path ?? '';
  const tightening = basename(path) === SUPPRESSIONS_FILE && tightensEdit({ input, current });
  const byPath = pathRefusal({ path, cwd, checkPaths, tightening });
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
