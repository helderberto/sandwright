import { fillPrompt } from './fill-prompt.ts';
import { withPersonNote } from './person-note.ts';

const TASK = 'Sort the list.';
const note = { text: 'The fixture is stale.', addedAt: '2026-12-05T11:00:00.000Z' };

describe('withPersonNote', () => {
  it('puts the note after the task, in its own section, as guidance from the person', () => {
    const task = withPersonNote({ task: `${TASK}\n`, note });

    expect(task).toBe(
      [
        TASK,
        '',
        '## A note from the person running sandwright',
        '',
        'They read how the last run went, and give this guidance for this pass:',
        '',
        'The fixture is stale.',
      ].join('\n'),
    );
  });

  it('keeps quotes and newlines as written', () => {
    const text = 'The "fixture" is stale.\nIt\'s in `test/fixtures`.';

    expect(withPersonNote({ task: TASK, note: { ...note, text } })).toContain(text);
  });

  it('leaves {{KEY}} placeholders in the note for nothing to fill', () => {
    const task = withPersonNote({
      task: TASK,
      note: { ...note, text: 'Keep {{ISSUE_BODY}} as is' },
    });

    expect(fillPrompt({ text: task, args: { ISSUE_BODY: 'filled' } })).not.toContain('filled');
  });

  it('leaves the task as it was without a note', () => {
    expect(withPersonNote({ task: TASK, note: undefined })).toBe(TASK);
  });
});
