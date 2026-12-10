import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { makeRunner } from './make-runner.ts';

describe('makeRunner', () => {
  it('builds a runner from the secrets and the machine config', () => {
    const tools = { gh: vi.fn(), git: vi.fn() };

    expect(
      makeRunner({
        secrets: {},
        machine: { defaults: {} },
        tools,
        plan: { labels: DEFAULT_LABEL_NAMES, settings: DEFAULT_SETTINGS, merge: true },
      }),
    ).toBeTypeOf('function');
  });
});
