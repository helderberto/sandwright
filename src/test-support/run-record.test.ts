import { runRecord } from './run-record.ts';

describe('runRecord', () => {
  it('builds a record, changing only the fields given', () => {
    expect(runRecord({ status: 'done' })).toMatchObject({
      id: 'sandwright-fix-login-20261205-0930',
      status: 'done',
    });
  });
});
