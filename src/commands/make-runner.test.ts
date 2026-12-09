import { makeRunner } from './make-runner.ts';

describe('makeRunner', () => {
  it('builds a runner from the secrets and the machine config', () => {
    const tools = { gh: vi.fn(), git: vi.fn() };

    expect(makeRunner({ secrets: {}, machine: { defaults: {} }, tools, merge: true })).toBeTypeOf(
      'function',
    );
  });
});
