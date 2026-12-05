import { fail, ok, warn } from './result.ts';

describe('result', () => {
  it('builds an ok result without a fix', () => {
    expect(ok({ id: 'a', label: 'A', detail: 'fine' })).toEqual({
      id: 'a',
      label: 'A',
      status: 'ok',
      detail: 'fine',
      fix: null,
    });
  });

  it('builds warn and fail results with their fix', () => {
    expect(warn({ id: 'a', label: 'A', detail: 'meh', fix: 'do x' })).toMatchObject({
      status: 'warn',
      fix: 'do x',
    });
    expect(fail({ id: 'a', label: 'A', detail: 'no', fix: 'do y' })).toMatchObject({
      status: 'fail',
      fix: 'do y',
    });
  });
});
