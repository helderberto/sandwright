import { runRecord } from '#/test-support';
import { parseRunRecord } from './parse-run-record.ts';

const record = runRecord();

describe('parseRunRecord, branchPrefix', () => {
  it('keeps the branch prefix a run was made under', () => {
    expect(parseRunRecord({ ...record, branchPrefix: 'ai/' })?.branchPrefix).toBe('ai/');
  });

  it('reads a record from before branchPrefix as having none', () => {
    expect(parseRunRecord({ ...record, branchPrefix: undefined })).not.toHaveProperty(
      'branchPrefix',
    );
  });
});
