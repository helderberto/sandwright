import { PlanLimitError } from './plan-limit-error.ts';

describe('PlanLimitError', () => {
  it('carries the reset time', () => {
    const error = new PlanLimitError({ resetAt: '2026-12-07T18:00:00.000Z' });
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      name: 'PlanLimitError',
      message: 'Plan limit reached',
      resetAt: '2026-12-07T18:00:00.000Z',
    });
  });
});
