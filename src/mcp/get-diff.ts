import { defaultBranch } from '#/clean';
import type { Exec } from '#/exec';
import { createRedact } from '#/shared';
import { DIFF_BYTES, DIFF_FLAGS, HEADS, UNTRUSTED_NOTICE } from './constants.ts';
import { findRun } from './find-run.ts';
import { errorResult, textResult, untrusted } from './tool-result.ts';
import { truncateBytes } from './truncate-bytes.ts';
import type { GetDiffInput, ToolHandler } from './types.ts';

const succeeds = (run: Promise<string>) =>
  run.then(
    () => true,
    () => false,
  );

const parseCommits = (log: string) =>
  log
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const [sha = '', ...subject] = line.split(' ');
      return { sha, subject: subject.join(' ') };
    });

// The ref under refs/heads/, so a branch name can never pass as an option.
const readDiff = async ({
  git,
  ref,
  redact,
}: {
  git: Exec;
  ref: string;
  redact: (text: string) => string;
}) => {
  const base = await defaultBranch(git);
  const mergeBase = (await git(['merge-base', base.ref, ref])).trim();
  const [log, stat, diff] = await Promise.all([
    git(['log', '--no-color', '--format=%h %s', `${base.ref}..${ref}`, '--']),
    git(['diff', ...DIFF_FLAGS, '--stat', mergeBase, ref, '--']),
    git(['diff', ...DIFF_FLAGS, mergeBase, ref, '--']),
  ]);
  return {
    baseBranch: base.name,
    mergeBase,
    commits: parseCommits(redact(log)),
    stat: redact(stat).trimEnd(),
    diff: redact(diff),
  };
};

const commitsText = (count: number) => (count === 1 ? '1 commit' : `${count} commits`);

export const getDiff: ToolHandler<GetDiffInput> = async ({ input, deps }) => {
  const found = await findRun({ id: input.id, readRuns: deps.readRuns });
  if ('error' in found) {
    return found.error;
  }
  const { id, repo, branch } = found.record;
  if (!(await deps.isDirectory(repo))) {
    return errorResult(`The run's repo folder doesn't exist: ${repo}`);
  }
  const git = deps.git(repo);
  if (!(await succeeds(git(['rev-parse', '--is-inside-work-tree'])))) {
    return errorResult(`The run's repo folder isn't a git repo: ${repo}`);
  }
  const ref = `${HEADS}${branch}`;
  if (!(await succeeds(git(['rev-parse', '--verify', '-q', ref])))) {
    return errorResult(
      `The branch ${branch} no longer exists in ${repo}: it was merged and deleted, or removed by sandwright clean --branches.`,
    );
  }
  const redact = createRedact(deps.readSecrets([repo]));
  const read = await readDiff({ git, ref, redact }).catch((error: unknown) =>
    error instanceof Error ? error : new Error(String(error)),
  );
  if (read instanceof Error) {
    return errorResult(`git couldn't read the diff: ${redact(read.message)}`);
  }
  const maxBytes = input.maxBytes ?? DIFF_BYTES.default;
  const diff = truncateBytes({ text: read.diff, maxBytes });
  const summary = `Run ${id}: branch ${branch} is ${commitsText(read.commits.length)} ahead of ${read.baseBranch} (merge-base ${read.mergeBase.slice(0, 12)}).`;
  const body = [
    'Commits, newest first:',
    ...read.commits.map(({ sha, subject }) => `${sha} ${subject}`),
    '',
    'Files changed:',
    read.stat,
    '',
    'Diff:',
    diff.text,
  ].join('\n');
  const cut = diff.truncated
    ? [
        `The diff was cut to ${maxBytes} of ${diff.totalBytes} bytes. Call get_diff with a larger maxBytes (up to ${DIFF_BYTES.max}), or read the branch in the repo.`,
      ]
    : [];
  return textResult({
    parts: [summary, untrusted(body), ...cut],
    structured: {
      id,
      repo,
      branch,
      baseBranch: read.baseBranch,
      mergeBase: read.mergeBase,
      commits: read.commits,
      stat: read.stat,
      diff: diff.text,
      truncated: diff.truncated,
      diffBytes: diff.totalBytes,
      notice: UNTRUSTED_NOTICE,
    },
  });
};
