import { COMPACT_HEADING, compactNote } from './compact-note.ts';

const state = { log: 'abc1234 feat: add a flag (#7)\n', status: ' M src/flag.ts\n' };

describe('compactNote', () => {
  it("adds the commits and the worktree's state to the note", () => {
    expect(compactNote({ note: '- **Done**: the flag\n', ...state })).toBe(
      [
        '- **Done**: the flag',
        '',
        COMPACT_HEADING,
        '',
        'sandwright wrote this as the context compacted. Finish and commit what `git status` shows.',
        '',
        'Commits since the run began:',
        '',
        '```text',
        'abc1234 feat: add a flag (#7)',
        '```',
        '',
        '`git status --short`:',
        '',
        '```text',
        ' M src/flag.ts',
        '```',
        '',
      ].join('\n'),
    );
  });

  it('starts a note when there is none, and marks empty state', () => {
    const note = compactNote({ note: '', log: '', status: '' });

    expect(note.startsWith(`${COMPACT_HEADING}\n`)).toBe(true);
    expect(note).toContain('```text\n(none)\n```');
  });

  it('replaces the section from the last compaction, and keeps what follows it', () => {
    const first = compactNote({ note: '- **Done**: a\n', log: 'old', status: '' });
    const note = compactNote({ note: `${first}\n## Open questions\n\n- why\n`, ...state });

    expect(note.match(new RegExp(COMPACT_HEADING, 'g'))).toHaveLength(1);
    expect(note).not.toContain('old');
    expect(note).toContain('## Open questions\n\n- why');
    expect(note).toContain('abc1234 feat: add a flag (#7)');
  });
});
