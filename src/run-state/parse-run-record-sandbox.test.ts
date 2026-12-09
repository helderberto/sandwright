import { runRecord } from '#/test-support';
import { parseRunRecord } from './parse-run-record.ts';

describe('parseRunRecord: sandbox', () => {
  it.each(['seatbelt', 'bwrap'])(
    'reads a record from the removed %s sandbox as sandwright',
    (sandbox) => {
      expect(parseRunRecord({ ...runRecord(), sandbox })?.sandbox).toBe('sandwright');
    },
  );

  it('refuses a record whose sandbox is not a name', () => {
    expect(parseRunRecord({ ...runRecord(), sandbox: 4 })).toBeNull();
  });
});
