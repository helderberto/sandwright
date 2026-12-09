import { promptNotes } from './prompt-notes.ts';

describe('promptNotes', () => {
  it('is empty without hooks', async () => {
    await expect(promptNotes({})).resolves.toEqual([]);
  });

  it('puts the overlap note before the main change note', async () => {
    const notes = await promptNotes({
      overlaps: async () => [
        { runId: 'a', other: 'b', otherLabel: '#2', files: ['x.ts'], later: true },
      ],
      mainChanges: async () => [
        { pr: 'https://github.com/me/app/pull/9', title: 'T', files: ['y.ts'] },
      ],
    });

    const text = notes.join('\n');
    expect(text.indexOf('#2')).toBeLessThan(text.indexOf('Main moved'));
  });
});
