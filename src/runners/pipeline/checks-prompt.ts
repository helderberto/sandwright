import { BLOCKED_SIGNAL } from './parse-blocked.ts';
import { NEEDS_YOU_TAG } from './parse-needs-you.ts';

// How much of a failed check's output the agent's next pass gets.
const OUTPUT_LINES = 120;

export const SECRET_CHECK = 'secret scan';
export const GUARD_CHECK = 'guarded paths';
export const FAIL_FIRST_CHECK = 'new tests fail without the change';

export interface CheckFailure {
  readonly command: string;
  readonly exitCode: number;
  readonly output: string;
}

// Where the diff adds what looks like a secret. The text itself never reaches a prompt or log.
export interface SecretFound {
  readonly command: typeof SECRET_CHECK;
  readonly file: string;
  readonly line: number;
}

// The diff changes what the agent may not: CI, the changelog, or what defines the checks.
// refusal is the message the edit hook gives for the same change.
export interface GuardRefused {
  readonly command: typeof GUARD_CHECK;
  // What changed, in backticks, for a prompt.
  readonly subject: string;
  readonly refusal: string;
}

// No test file the run added or changed failed an assertion on the default branch's code.
// Each either passed or couldn't load there.
export interface NotFailingFirst {
  readonly command: typeof FAIL_FIRST_CHECK;
  readonly passing: readonly string[];
  readonly unloadable: readonly string[];
}

export type Failure = CheckFailure | SecretFound | GuardRefused | NotFailingFirst;

const FAKE_SECRET = "`['sk', 'live', 'f'.repeat(24)].join('_')`";

const list = (checks: readonly string[]) =>
  checks.length === 0
    ? '- none: only the secret scan'
    : checks.map((command) => `- \`${command}\``).join('\n');

// Output from a check must never be filled in as a {{KEY}} placeholder.
export const inert = (text: string) => text.replaceAll('{{', '{ {').replaceAll('}}', '} }');

export const tail = (output: string) =>
  output.trimEnd().split('\n').slice(-OUTPUT_LINES).join('\n');

export const checksPrompt = ({ task, checks }: { task: string; checks: readonly string[] }) =>
  [
    task.trimEnd(),
    '',
    '---',
    '',
    '## Checks',
    '',
    "When you print the completion signal, sandwright checks it for guarded paths, such as `.github/`, and scans your branch's diff for secrets.",
    'Then sandwright runs these in your sandbox, in order.',
    'If one fails, you get its output and another pass:',
    '',
    list(checks),
    '',
    "So don't run the full set yourself. Before you finish, run only what covers your change:",
    'the tests next to the files you touched, and typecheck or lint for those files',
    'when the project offers a way to scope them.',
    '',
    'Run a long command in the foreground, with its output.',
    'Never wait on a background command without printing progress.',
    '',
    `Build a fake secret in tests from parts, such as ${FAKE_SECRET}. Never write it whole.`,
    '',
    '## Criteria only a person can check',
    '',
    'Some acceptance criteria need a person, such as running on a real Mac or granting a permission.',
    "Don't block on them. Finish and check everything else, list each of those criteria",
    `one per line as \`- criterion\` between \`<${NEEDS_YOU_TAG}>\` and \`</${NEEDS_YOU_TAG}>\`,`,
    'then print the completion signal. The run merges, and a follow-up issue holds your list.',
    'List only what you cannot check in this sandbox, even by a test or a recorded fixture.',
    '',
    '## If you are blocked',
    '',
    "When you can't finish for a reason you can't fix, commit what you have,",
    `print \`${BLOCKED_SIGNAL}\` followed by one or two sentences saying what you need, and stop.`,
    'Such as: a check fails the same way on the default branch, the task is unclear,',
    'or it needs a decision or access only a person has. The run ends as blocked, for a person.',
    'Never use it to skip work you can do, or because the work is hard or slow.',
    '',
  ].join('\n');

const commandFailed = (failure: CheckFailure) => [
  'You printed the completion signal, then sandwright ran the checks in your sandbox.',
  `\`${failure.command}\` exited with ${failure.exitCode}. The end of its output:`,
  '',
  '```text',
  inert(tail(failure.output)),
  '```',
  '',
  "Fix the cause. Don't skip, weaken or delete tests, rules or checks to make them pass.",
  `Commit, rerun \`${failure.command}\`, and print the completion signal only when it passes.`,
];

const secretFound = (found: SecretFound) => [
  "You printed the completion signal, then sandwright scanned your branch's diff for secrets.",
  `\`${found.file}:${found.line}\` adds what looks like a secret, and a branch with one is never published.`,
  '',
  `If it is a fake for a test, build it from parts, such as ${FAKE_SECRET}.`,
  'Never write it whole. If it is a real secret, remove it, and keep it out of the history too.',
  'Commit, and print the completion signal once no added line looks like a secret.',
];

const guardRefused = (refused: GuardRefused) => [
  "You printed the completion signal, then sandwright checked your branch's diff against the guarded paths.",
  `${refused.subject} changed. ${refused.refusal}`,
  '',
  'Revert that change, commit, and print the completion signal.',
];

const files = (names: readonly string[]) => inert(names.map((file) => `\`${file}\``).join(', '));

const cantLoad = (found: NotFailingFirst) => [
  `These tests can't load on the default branch's code: ${files(found.unloadable)}.`,
  'A test that fails there only for a missing import, export or helper proves nothing about behaviour.',
  'Add a test that fails on behaviour, for example by keeping the new helper out of its imports,',
  'or by driving the change through code the default branch already has.',
];

const notFailingFirst = (found: NotFailingFirst) => [
  "The checks passed, then sandwright ran your new and changed tests on the default branch's code.",
  ...(found.passing.length === 0
    ? []
    : [
        `These tests pass without your change: ${files(found.passing)}. Add or fix a test that fails without it.`,
      ]),
  ...(found.unloadable.length === 0 ? [] : cantLoad(found)),
  '',
  "A test that passes without your change doesn't test it. Commit, and print the completion signal.",
];

const failureLines = (failure: Failure) => {
  if ('refusal' in failure) {
    return guardRefused(failure);
  }
  if ('file' in failure) {
    return secretFound(failure);
  }
  return 'passing' in failure ? notFailingFirst(failure) : commandFailed(failure);
};

// Why the last pass ended, for the From sandwright section.
export const failedCheckLines = (failure: Failure) => [
  ...failureLines(failure),
  'sandwright runs every check again after that.',
];

// What the record keeps of a failure: a command's output, or what the step found.
export const failureOutput = (failure: Failure) => {
  if ('refusal' in failure) {
    return `${failure.subject}: ${failure.refusal}`;
  }
  if ('file' in failure) {
    return `${failure.file}:${failure.line} adds what looks like a secret`;
  }
  if (!('passing' in failure)) {
    return tail(failure.output);
  }
  return failure.passing.length === 0
    ? `These tests can't load without the change: ${failure.unloadable.join(', ')}`
    : `These tests pass without the change: ${failure.passing.join(', ')}`;
};
