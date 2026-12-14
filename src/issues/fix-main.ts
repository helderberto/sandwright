import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { createRedact } from '#/shared';
import { LIST_LIMIT } from './constants.ts';

export const FIX_MAIN_MARKER = '<!-- sandwright:fix-main -->';
const OUTPUT_LINES = 40;
const SHORT_SHA = 7;

const openFixMains = async (gh: Exec): Promise<readonly number[]> => {
  const open: readonly { number: number; body: string }[] = JSON.parse(
    await gh(['issue', 'list', '--state', 'open', '--limit', LIST_LIMIT, '--json', 'number,body']),
  );
  return open.filter(({ body }) => body.includes(FIX_MAIN_MARKER)).map(({ number }) => number);
};

// Opens the one issue that gets a red main fixed: top priority, so the watch picks it first.
// Does nothing while a fix-main issue is open.
export const openFixMain = async ({
  gh,
  labels,
  red: { failure, sha, secrets },
}: {
  gh: Exec;
  labels: LabelNames;
  red: {
    failure: { command: string; output: string };
    sha: string;
    secrets: readonly string[];
  };
}) => {
  if ((await openFixMains(gh)).length > 0) {
    return;
  }
  const short = sha.slice(0, SHORT_SHA);
  const tail = failure.output.trimEnd().split('\n').slice(-OUTPUT_LINES).join('\n');
  const body = [
    FIX_MAIN_MARKER,
    `\`${failure.command}\` fails on main at ${short}. Fix it on main. No run starts until it passes.`,
    '',
    '```',
    createRedact(secrets)(tail),
    '```',
  ].join('\n');
  await gh([
    'issue',
    'create',
    '--title',
    `Main is red: ${failure.command} fails at ${short}`,
    '--label',
    labels.priorityHigh,
    '--label',
    labels.ready,
    '--body',
    body,
  ]);
};

export const closeFixMain = async ({ gh }: { gh: Exec }) => {
  for (const number of await openFixMains(gh)) {
    await gh(['issue', 'close', String(number), '--comment', 'Main is green again.']);
  }
};
