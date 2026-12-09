import { DEFAULT_LABEL_NAMES } from '#/labels';
import { makeRunner } from './make-runner.ts';

describe('makeRunner', () => {
  it('builds a runner from the secrets and the machine config', () => {
    const tools = { gh: vi.fn(), git: vi.fn() };

    expect(
      makeRunner({
        secrets: {},
        machine: { defaults: {} },
        tools,
        labels: DEFAULT_LABEL_NAMES,
        merge: true,
      }),
    ).toBeTypeOf('function');
  });
});
