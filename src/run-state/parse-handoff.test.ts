import { runRecord } from '#/test-support';
import { parseHandoff } from './parse-handoff.ts';
import { parseRunRecord } from './parse-run-record.ts';

const handoff = {
  note: '## Done\n\nThe parser.',
  failedCheck: { command: 'npm test', output: 'FAIL src/a.test.ts' },
};

describe('parseHandoff', () => {
  it('keeps the note and the failed check', () => {
    expect(parseHandoff(handoff)).toEqual(handoff);
  });

  it('keeps a note without a failed check', () => {
    expect(parseHandoff({ note: 'Next: the flag.', failedCheck: null })).toEqual({
      note: 'Next: the flag.',
      failedCheck: null,
    });
  });

  it('reads a malformed failed check as none', () => {
    expect(parseHandoff({ note: 'x', failedCheck: { command: 1 } })?.failedCheck).toBeNull();
  });

  it('reads anything without a note as no handoff', () => {
    expect(parseHandoff(undefined)).toBeNull();
    expect(parseHandoff({ failedCheck: null })).toBeNull();
  });
});

describe('parseRunRecord, a handoff', () => {
  it('keeps the handoff', () => {
    expect(parseRunRecord(runRecord({ handoff }))?.handoff).toEqual(handoff);
  });

  it('reads a record from before handoff notes as having none', () => {
    expect(parseRunRecord({ ...runRecord(), handoff: undefined })?.handoff).toBeNull();
  });
});
