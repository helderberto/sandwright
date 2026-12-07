import { runRecord } from '#/test-support';
import { parseRunRecord } from './parse-run-record.ts';

const record = runRecord();

describe('parseRunRecord, refusing a record', () => {
  it.each([
    ['not an object', 'text'],
    ['null', null],
    ['an unknown status', { ...record, status: 'exploded' }],
    ['an unknown sandbox', { ...record, sandbox: 'docker' }],
    ['an unsafe id', { ...record, id: '../etc' }],
    ['a missing field', { ...record, logPath: undefined }],
    ['a malformed issue', { ...record, issue: { number: '42' } }],
    ['a string pid', { ...record, pid: '4242' }],
  ])('rejects %s', (_, value) => {
    expect(parseRunRecord(value)).toBeNull();
  });
});

describe('parseRunRecord, the fail-first result', () => {
  it('reads it, or none from a record written before it or malformed', () => {
    const result = { failed: 3, total: 4 };

    expect(parseRunRecord({ ...record, failFirst: result })?.failFirst).toEqual(result);
    expect(parseRunRecord({ ...record, failFirst: undefined })?.failFirst).toBeNull();
    expect(
      parseRunRecord({ ...record, failFirst: { failed: 'all', total: 1 } })?.failFirst,
    ).toBeNull();
  });
});
