import type { RunNote } from '#/shared';
import { inert } from './checks-prompt.ts';

// The task with the note sandwright continue gave, for the pass after it.
export const withPersonNote = ({ task, note }: { task: string; note: RunNote | undefined }) =>
  note === undefined
    ? task
    : [
        task.trimEnd(),
        '',
        '## A note from the person running sandwright',
        '',
        'They read how the last run went, and give this guidance for this pass:',
        '',
        inert(note.text),
      ].join('\n');
