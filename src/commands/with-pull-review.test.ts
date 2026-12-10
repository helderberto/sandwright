import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Job, RunContext, Runner } from '#/shared';
import { DEFAULT_SETTINGS } from '#/shared';
import { withPullReview } from './with-pull-review.ts';

const tools = { gh: vi.fn(async () => ''), git: vi.fn(async () => '') };
const options = {
  tools,
  secrets: [],
  labels: DEFAULT_LABEL_NAMES,
  settings: DEFAULT_SETTINGS,
  merge: true,
};
const context = { signal: new AbortController().signal } as RunContext;

describe('withPullReview', () => {
  it('lets an issue run post its review on the pull request', async () => {
    const runner = vi.fn<Runner>(async () => ({ commits: 1, completed: true }));

    await withPullReview({ runner, ...options })(
      { issue: { number: 9, title: 'Sort' }, logPath: 'x.log' } as Job,
      context,
    );

    expect(runner.mock.calls[0]?.[1].postReview).toBeTypeOf('function');
  });

  it('keeps a run with no issue on the in-sandbox review', async () => {
    const runner = vi.fn<Runner>(async () => ({ commits: 1, completed: true }));

    await withPullReview({ runner, ...options })({ issue: null, logPath: 'x.log' } as Job, context);

    expect(runner.mock.calls[0]?.[1].postReview).toBeUndefined();
  });
});
