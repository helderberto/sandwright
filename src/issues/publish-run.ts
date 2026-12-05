import { findSecret, type IssueRef } from '#/shared';
import { GUARDED_DIR, READY_LABEL } from './constants.ts';
import type { Exec } from '#/exec';

// git diff runs no program the repo's config names: the branch is the agent's work.
const DIFF = ['diff', '--no-ext-diff', '--no-textconv'];

const fileWithSecret = ({ diff, secrets }: { diff: string; secrets: readonly string[] }) =>
  diff.split('\n').reduce<{ file: string; found: string | null }>(
    (state, line) => {
      if (state.found !== null) {
        return state;
      }
      if (line.startsWith('+++ ')) {
        return { ...state, file: line.replace(/^\+\+\+ (b\/)?/, '') };
      }
      if (line.startsWith('+') && findSecret({ text: line.slice(1), secrets })) {
        return { ...state, found: state.file };
      }
      return state;
    },
    { file: '', found: null },
  ).found;

export const publishRun = async ({
  tools,
  run,
}: {
  tools: { gh: Exec; git: Exec };
  run: { branch: string; issue: IssueRef; secrets: readonly string[] };
}) => {
  const { branch, issue } = run;
  const changed = await tools.git([...DIFF, '--name-only', `HEAD...${branch}`]);
  const guarded = changed.split('\n').find((file) => file.startsWith(GUARDED_DIR));
  if (guarded !== undefined) {
    throw new Error(`it changes ${guarded}: review the branch, then push it yourself`);
  }
  const diff = await tools.git([...DIFF, '--unified=0', `HEAD...${branch}`]);
  const leaked = fileWithSecret({ diff, secrets: run.secrets });
  if (leaked !== null) {
    throw new Error(
      `it adds what looks like a secret to ${leaked}: review the branch, then push it yourself`,
    );
  }
  await tools.git(['push', 'origin', branch]);
  const url = await tools.gh([
    'pr',
    'create',
    '--draft',
    '--head',
    branch,
    '--title',
    `${issue.title} (#${issue.number})`,
    '--body',
    `Closes #${issue.number}\n\nBuilt by sandwright.`,
  ]);
  await tools.gh(['issue', 'edit', String(issue.number), '--remove-label', READY_LABEL]);
  return url.trim();
};
