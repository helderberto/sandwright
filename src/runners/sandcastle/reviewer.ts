import { decisionBrief, HANDOFF_NOTE, REVIEW_VERDICT, type Decision, type Review } from '#/shared';
import { parseReview } from './parse-review.ts';
import { reviewerPrompt, type HeadFile } from './review-prompt.ts';

type SandboxExec = (
  command: string,
  options?: { stdin?: string },
) => Promise<{ exitCode: number; stdout: string; stderr: string }>;

const quote = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

// No tools: the reviewer reads what its prompt holds, and can neither edit nor commit.
export const reviewCommand = (model: string) =>
  `claude -p --model ${quote(model)} --tools '' --strict-mcp-config --output-format text`;

// Against the default branch, so a continued run's earlier commits count too.
export const reviewDiffCommand = (base: string, main?: string) =>
  [
    'git diff --no-ext-diff --no-textconv --no-color',
    `"$(git merge-base HEAD ${main === undefined ? '"$(git symbolic-ref --quiet refs/remotes/origin/HEAD || echo main)"' : quote(main)} 2>/dev/null || echo ${base})"`,
    'HEAD',
    `-- . ':(exclude)${HANDOFF_NOTE}'`,
  ].join(' ');

const AGENTS_COMMAND = 'cat AGENTS.md 2>/dev/null || true';

// Capped, so a large file can't crowd the diff out of the reviewer's context.
const FILE_BYTES = 20_000;

export const headFileCommand = (path: string) =>
  `git show ${quote(`HEAD:${path}`)} 2>/dev/null | head -c ${FILE_BYTES}`;

const namedFiles = (review: Review) => [
  ...new Set(review.findings.map(({ file }) => file).filter((file) => file !== '')),
];

// A separate agent, in the same sandbox, that gets nothing from the coder's session.
export const runReviewer = async ({
  exec,
  log,
  review,
}: {
  exec: SandboxExec;
  log: (text: string) => Promise<void>;
  review: {
    task: string;
    base: string;
    main?: string;
    model: string;
    proposal?: string | null;
    decision?: Decision;
  };
}) => {
  await log(`\nsandwright: review by ${review.model}\n`);
  const diff = await exec(reviewDiffCommand(review.base, review.main));
  const agents = await exec(AGENTS_COMMAND);
  const ask = async (files: readonly HeadFile[]) => {
    const prompt = reviewerPrompt({
      task: review.task,
      diff: diff.stdout,
      agents: agents.stdout,
      proposal: review.proposal ?? null,
      decision: review.decision === undefined ? null : decisionBrief(review.decision),
      files,
    });
    const result = await exec(reviewCommand(review.model), { stdin: prompt });
    await log(result.stdout);
    const parsed = parseReview(result.stdout);
    await log(reviewLog(parsed));
    return { output: result.stdout, parsed };
  };
  const first = await ask([]);
  const named = namedFiles(first.parsed);
  if (first.parsed.verdict === REVIEW_VERDICT.approve || named.length === 0) {
    return first.output;
  }
  // "The diff never touches X" may be wrong: main can already hold X. One more look, with X.
  await log('\nsandwright: review again, with the files it named\n');
  const files = await Promise.all(
    named.map(async (path) => ({ path, text: (await exec(headFileCommand(path))).stdout })),
  );
  return (await ask(files)).output;
};

export const reviewLog = (review: Review) =>
  [
    '',
    `sandwright: review: ${review.verdict}`,
    ...review.findings.map(({ file, line, problem }) => {
      const where = file === '' ? '' : `${file}${line === null ? '' : `:${line}`}: `;
      return `sandwright: - ${where}${problem}`;
    }),
    '',
  ].join('\n');
