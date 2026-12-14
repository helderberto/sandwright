import { runRecord } from '#/test-support';
import { parseRunRecord } from './parse-run-record.ts';

describe('parseRunRecord, evidence', () => {
  const record = JSON.parse(JSON.stringify(runRecord())) as Record<string, unknown>;
  const link = { name: 'light-360-home.png', url: 'https://github.com/me/app/blob/e/a.png' };

  it('keeps the evidence links of a record', () => {
    expect(parseRunRecord({ ...record, evidence: [link] })?.evidence).toEqual([link]);
  });

  it('drops a malformed link, and reads a malformed list as none', () => {
    expect(parseRunRecord({ ...record, evidence: [link, { name: 1 }, 'x'] })?.evidence).toEqual([
      link,
    ]);
    expect(parseRunRecord({ ...record, evidence: 'none' })).not.toHaveProperty('evidence');
  });
});
