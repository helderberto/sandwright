import { runRecord } from '#/test-support';
import { parseRunRecord } from './parse-run-record.ts';

describe('parseRunRecord, evidence', () => {
  const record = JSON.parse(JSON.stringify(runRecord())) as Record<string, unknown>;
  const file = { name: 'light-360-home.png' };

  it('keeps the screenshots of a record, by name only', () => {
    expect(
      parseRunRecord({ ...record, evidence: [{ ...file, url: 'https://x.test/a.png' }] })?.evidence,
    ).toEqual([file]);
  });

  it('drops a malformed entry, and reads a malformed list as none', () => {
    expect(parseRunRecord({ ...record, evidence: [file, { name: 1 }, 'x'] })?.evidence).toEqual([
      file,
    ]);
    expect(parseRunRecord({ ...record, evidence: 'none' })).not.toHaveProperty('evidence');
  });
});
