import { makeRun } from '#/test-support';

import { sentNotes } from './sent-notes';

const first = { text: 'Use the v2 API', addedAt: '2026-01-10T11:00:00.000Z' };
const second = { text: 'Skip the migration', addedAt: '2026-01-10T12:00:00.000Z' };

describe('sentNotes', () => {
  it('has none for a run without notes', () => {
    const run = makeRun();

    expect(sentNotes({ run, runs: [run] })).toEqual([]);
  });

  it("lists the run's note and its earlier tries' notes, oldest first", () => {
    const earlier = makeRun({ id: 'r1', status: 'incomplete', note: first });
    const other = makeRun({ id: 'r9', note: { text: 'Another task', addedAt: first.addedAt } });
    const run = makeRun({
      id: 'r2',
      status: 'failed',
      note: second,
      triage: {
        attention: true,
        needsYou: null,
        earlier: [{ id: 'r1', status: 'incomplete', queuedAt: earlier.queuedAt }],
        supersededBy: null,
      },
    });

    expect(sentNotes({ run, runs: [run, other, earlier] })).toEqual([first, second]);
  });
});
