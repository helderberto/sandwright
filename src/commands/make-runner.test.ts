import { makeRunner } from './make-runner.ts';

describe('makeRunner', () => {
  it('builds a runner from the secrets and the machine config', () => {
    const git = vi.fn();

    expect(makeRunner({ secrets: {}, machine: { defaults: {} }, git })).toBeTypeOf('function');
  });
});
