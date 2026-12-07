import { checksPrompt, inert } from './checks-prompt.ts';
import type { HandoffState } from './types.ts';

// Handoffs a run may make before it ends as incomplete, so it can't loop forever.
export const HANDOFF_CAP = 5;

// In the worktree, under .sandcastle/, which git ignores: the note never reaches the branch.
export const HANDOFF_NOTE = '.sandcastle/handoff.md';

const NOTE_ASK = [
  '## Your context has a limit',
  '',
  'sandwright ends this pass if your context grows past its limit, and a fresh agent carries on.',
  'So that a stop at any moment loses little:',
  '',
  '- Commit after each step that works.',
  `- Keep a short note in \`${HANDOFF_NOTE}\`: what's done, what's next, open problems.`,
  '  Update it after each step. Never commit it.',
  '',
].join('\n');

export const withNoteAsk = (prompt: string) => `${prompt.trimEnd()}\n\n${NOTE_ASK}`;

const block = (text: string) => ['```text', inert(text.trimEnd()) || '(none)', '```'];

export const handoffPrompt = ({
  task,
  checks,
  state,
}: {
  task: string;
  checks: readonly string[];
  state: HandoffState;
}) =>
  [
    checksPrompt({ task, checks }).trimEnd(),
    '',
    '## You carry on from an earlier agent',
    '',
    'Its context filled up, so sandwright ended its pass. Its commits are on this branch.',
    'Start with `git status`: finish and commit any work it left uncommitted.',
    '',
    `Its note, from \`${HANDOFF_NOTE}\`:`,
    '',
    ...block(state.note),
    '',
    'Commits since the run began:',
    '',
    ...block(state.log),
    '',
    '`git status --short` as it stopped:',
    '',
    ...block(state.status),
    '',
  ].join('\n');
