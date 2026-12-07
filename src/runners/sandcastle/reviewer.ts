import { HANDOFF_NOTE, type Review } from '#/shared';
import { parseReview } from './parse-review.ts';
import { reviewerPrompt } from './review-prompt.ts';

type SandboxExec = (
  command: string,
  options?: { stdin?: string },
) => Promise<{ exitCode: number; stdout: string; stderr: string }>;

const quote = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

// No tools: the reviewer reads what its prompt holds, and can neither edit nor commit.
export const reviewCommand = (model: string) =>
  `claude -p --model ${quote(model)} --tools '' --strict-mcp-config --output-format text`;

// Against the default branch, so a continued run's earlier commits count too.
export const reviewDiffCommand = (base: string) =>
  [
    'git diff --no-ext-diff --no-textconv --no-color',
    `"$(git merge-base HEAD "$(git symbolic-ref --quiet refs/remotes/origin/HEAD || echo main)" 2>/dev/null || echo ${base})"`,
    'HEAD',
    `-- . ':(exclude)${HANDOFF_NOTE}'`,
  ].join(' ');

const AGENTS_COMMAND = 'cat AGENTS.md 2>/dev/null || true';

// A separate agent, in the same sandbox, that gets nothing from the coder's session.
export const runReviewer = async ({
  exec,
  log,
  review,
}: {
  exec: SandboxExec;
  log: (text: string) => Promise<void>;
  review: { task: string; base: string; model: string; proposal?: string | null };
}) => {
  await log(`\nsandwright: review by ${review.model}\n`);
  const diff = await exec(reviewDiffCommand(review.base));
  const agents = await exec(AGENTS_COMMAND);
  const prompt = reviewerPrompt({
    task: review.task,
    diff: diff.stdout,
    agents: agents.stdout,
    proposal: review.proposal ?? null,
  });
  const result = await exec(reviewCommand(review.model), { stdin: prompt });
  await log(result.stdout);
  await log(reviewLog(parseReview(result.stdout)));
  return result.stdout;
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
