import { runRecord } from '#/test-support';
import { pendingNote } from './pending-note.ts';

const note = { text: 'The fixture is stale.', addedAt: '2026-12-05T11:00:00.000Z' };
const passAt = (startedAt: string) => ({
  number: 1,
  reason: 'continue' as const,
  prompt: 'Sort the list.',
  startedAt,
  endedAt: null,
  ended: null,
  contextSize: null,
});

describe('pendingNote', () => {
  it('gives the note no pass has started since', () => {
    const record = runRecord({ note, passes: [passAt('2026-12-05T10:00:00.000Z')] });

    expect(pendingNote(record)).toEqual(note);
  });

  it('gives nothing once a pass started after the note, so a later continue skips it', () => {
    const record = runRecord({ note, passes: [passAt('2026-12-05T11:00:01.000Z')] });

    expect(pendingNote(record)).toBeUndefined();
  });

  it('gives nothing without a note, or without a record', () => {
    expect(pendingNote(runRecord())).toBeUndefined();
    expect(pendingNote(null)).toBeUndefined();
  });
});
