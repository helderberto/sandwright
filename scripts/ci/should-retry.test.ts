import { shouldRetry } from './should-retry.ts';

const NOT_ACQUIRED =
  'The job was not acquired by Runner of type hosted even after multiple attempts';

const failed = (messages: readonly string[]) => ({
  conclusion: 'failure',
  annotations: messages.map((message) => ({ message })),
});

describe('shouldRetry', () => {
  it('retries a first attempt with a job that never got a runner', () => {
    const jobs = [failed(['Process completed with exit code 1.']), failed([NOT_ACQUIRED])];

    expect(shouldRetry({ runAttempt: 1, jobs })).toBe(true);
  });

  it('does not retry a later attempt', () => {
    expect(shouldRetry({ runAttempt: 2, jobs: [failed([NOT_ACQUIRED])] })).toBe(false);
  });

  it('does not retry a failure from a test', () => {
    const jobs = [failed(['Process completed with exit code 1.'])];

    expect(shouldRetry({ runAttempt: 1, jobs })).toBe(false);
  });

  it('retries a job GitHub cancelled because it never got a runner', () => {
    const jobs = [{ conclusion: 'cancelled', annotations: [{ message: NOT_ACQUIRED }] }];

    expect(shouldRetry({ runAttempt: 1, jobs })).toBe(true);
  });

  it('does not retry a job cancelled by a newer push', () => {
    const jobs = [{ conclusion: 'cancelled', annotations: [] }];

    expect(shouldRetry({ runAttempt: 1, jobs })).toBe(false);
  });

  it('ignores the annotation on a job that passed', () => {
    const jobs = [{ conclusion: 'success', annotations: [{ message: NOT_ACQUIRED }] }];

    expect(shouldRetry({ runAttempt: 1, jobs })).toBe(false);
  });

  it('does not retry a run with no jobs', () => {
    expect(shouldRetry({ runAttempt: 1, jobs: [] })).toBe(false);
  });
});
