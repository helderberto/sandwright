// A queued run the batch's budget ran out on: it never started, so the next batch runs it anew.
export class NotStartedError extends Error {
  constructor() {
    super('Not started: the budget ran out first');
    this.name = 'NotStartedError';
  }
}
