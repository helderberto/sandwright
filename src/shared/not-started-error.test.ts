import { NotStartedError } from './not-started-error.ts';

describe('NotStartedError', () => {
  it('says the budget ran out before the run started', () => {
    expect(new NotStartedError()).toMatchObject({
      name: 'NotStartedError',
      message: 'Not started: the budget ran out first',
    });
  });
});
