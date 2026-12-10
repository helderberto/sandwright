import { explainError, shortRunId, type RunRecord } from '#/shared';
import { evidenceMarker, SECTION_LIMIT } from './constants.ts';
import { noteSection } from './note-sections.ts';
import { safeText } from './safe-text.ts';

// What git knows of the run's branch, and the secret values to withhold.
interface Work {
  readonly commits: readonly string[];
  readonly secrets: readonly string[];
}

const TAIL_MARK = '(trimmed) …';

// A check's output matters at its end: keep the last characters.
const tail = (text: string) =>
  text.length <= SECTION_LIMIT
    ? text
    : `${TAIL_MARK}${text.slice(-(SECTION_LIMIT - TAIL_MARK.length - 50))}`;

const fenced = (text: string) => ['```text', text === '' ? '(none)' : text, '```'];

const whyItStopped = ({ record, secrets }: { record: RunRecord; secrets: readonly string[] }) => {
  const cause = explainError({
    error: record.error ?? `Out of passes: all ${record.maxIterations} used`,
    budget: record.batch?.budget ?? null,
    prUrl: record.prUrl,
  });
  const explained =
    cause.explanation === null ? cause.title : `${cause.title}. ${cause.explanation}`;
  return [safeText({ text: explained, secrets }), '', `Next: ${cause.action}`];
};

// Names the reviewer's agent and model, when the record has them.
const reviewer = ({ reviewAgent, reviewModel }: RunRecord) => {
  const named = [reviewAgent, reviewModel].filter((part) => part !== null && part !== '');
  return named.length === 0 ? '' : ` (${named.join(' on ')})`;
};

const evidence = ({ record, secrets }: { record: RunRecord; secrets: readonly string[] }) => {
  const check = record.handoff?.failedCheck ?? null;
  const findings = (record.reviews.at(-1)?.findings ?? []).map(
    ({ file, line, problem }) => `${file}${line === null ? '' : `:${line}`}: ${problem}`,
  );
  return [
    ...(check === null
      ? []
      : [
          `\`${safeText({ text: check.command, secrets })}\` failed:`,
          '',
          ...fenced(safeText({ text: tail(check.output), secrets })),
          '',
        ]),
    ...(record.error === null
      ? []
      : ['Error:', '', ...fenced(safeText({ text: record.error, secrets })), '']),
    ...(findings.length === 0
      ? []
      : [
          `The reviewer's findings${reviewer(record)}:`,
          '',
          ...fenced(safeText({ text: findings.join('\n'), secrets })),
        ]),
  ];
};

const tried = ({ record, secrets }: { record: RunRecord; secrets: readonly string[] }) => {
  const dropped = safeText({
    text: noteSection({ note: record.handoff?.note ?? '', name: 'Tried and dropped' }),
    secrets,
  });
  return [
    ...record.passes.map(
      (pass) => `- Pass ${pass.number} (${pass.reason}): ${pass.ended ?? 'stopped'}`,
    ),
    ...(dropped === '' ? [] : ['', 'Tried and dropped:', '', ...fenced(dropped)]),
  ];
};

const where = ({ record, work }: { record: RunRecord; work: Work }) => {
  const repoUrl = record.issueUrl?.replace(/\/issues\/\d+$/, '') ?? null;
  return [
    `Branch \`${record.branch}\`${repoUrl === null ? '' : `: ${repoUrl}/compare/${record.branch}`}`,
    '',
    ...fenced(safeText({ text: tail(work.commits.join('\n')), secrets: work.secrets })),
  ];
};

const needed = ({ record, secrets }: { record: RunRecord; secrets: readonly string[] }) => {
  const question = safeText({
    text: noteSection({ note: record.handoff?.note ?? '', name: 'Open questions' }),
    secrets,
  });
  return question === ''
    ? ['A decision on how to go on: the agent left no question.']
    : fenced(question);
};

const section = ({ title, lines }: { title: string; lines: readonly string[] }) => [
  `### ${title}`,
  '',
  ...lines,
  '',
];

// A new comment when a run can't go on, so the issue's watchers are notified.
// Agent text is withheld when it looks like a secret, and each section is trimmed.
export const evidenceComment = ({ record, work }: { record: RunRecord; work: Work }) =>
  [
    evidenceMarker(record.id),
    `sandwright run \`${shortRunId(record.id)}\` can't go on.`,
    '',
    ...section({ title: 'Why it stopped', lines: whyItStopped({ record, secrets: work.secrets }) }),
    ...section({ title: 'Evidence', lines: evidence({ record, secrets: work.secrets }) }),
    ...section({ title: 'What was tried', lines: tried({ record, secrets: work.secrets }) }),
    ...section({ title: 'Where the work is', lines: where({ record, work }) }),
    ...section({ title: "What's needed", lines: needed({ record, secrets: work.secrets }) }),
    ...section({
      title: 'How to continue',
      lines: [`\`sandwright continue ${shortRunId(record.id)} --note "…"\``],
    }),
  ]
    .join('\n')
    .trimEnd();
