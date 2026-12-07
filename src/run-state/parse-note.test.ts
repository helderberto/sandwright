import { parseNote } from './parse-note.ts';

describe('parseNote', () => {
  it('keeps the text and when it was added', () => {
    const note = { text: 'The fixture is stale.', addedAt: '2026-12-05T09:29:00.000Z' };

    expect(parseNote({ ...note, extra: true })).toEqual(note);
  });

  it.each([null, undefined, 'text', { text: 3, addedAt: 'x' }, { text: 'a' }])(
    'reads %j as no note',
    (value) => {
      expect(parseNote(value)).toBeNull();
    },
  );
});
