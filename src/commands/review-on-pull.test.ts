import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import type { Job, PostedReview, Review } from '#/shared';
import { DEFAULT_SETTINGS } from '#/shared';
import { reviewOnPull } from './review-on-pull.ts';

const BRANCH = 'sandwright/9-sort';
const URL = 'https://github.com/me/app/pull/9';
const ISSUE = { number: 9, title: 'Sort' };
const PULL = { number: 9, url: URL, branch: BRANCH };
const CHANGES: Review = {
  verdict: 'changes',
  findings: [{ file: 'src/a.ts', line: 12, problem: 'Off by one' }],
};
const APPROVE: Review = { verdict: 'approve', findings: [] };
const PREVIOUS: PostedReview = { pull: PULL, comments: [101] };

const job = (fields: Partial<Job> = {}) =>
  ({ branch: BRANCH, issue: ISSUE, pull: null, ...fields }) as Job;

const THREADS = JSON.stringify({
  data: {
    repository: {
      pullRequest: {
        reviewThreads: { nodes: [{ id: 'T-1', comments: { nodes: [{ databaseId: 101 }] } }] },
      },
    },
  },
});

const setup = ({ pushFails = false, guarded = '' } = {}) => {
  const git = vi.fn<Exec>(async (args) => {
    if (args[0] === 'push' && pushFails) {
      throw new Error('git push failed: rejected');
    }
    if (args.includes('--name-only')) {
      return guarded;
    }
    return args[0] === 'rev-parse' ? 'abc123\n' : '';
  });
  const gh = vi.fn<Exec>(async (args) => {
    if (args[0] === 'pr' && args[1] === 'create') {
      return `${URL}\n`;
    }
    if (args[0] === 'pr' && args[1] === 'list') {
      return '[]';
    }
    if (args.some((arg) => arg.startsWith('query=query'))) {
      return THREADS;
    }
    return '{"id":101}';
  });
  const log = vi.fn<(text: string) => void>();
  return { git, gh, log };
};

const ghCalls = (gh: ReturnType<typeof setup>['gh']) => gh.mock.calls.map(([a]) => a.join(' '));

describe('reviewOnPull', () => {
  it('opens a draft pull request on the first round, and posts the review on it', async () => {
    const { git, gh, log } = setup();
    const post = reviewOnPull({
      job: job(),
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      log,
    });

    const posted = await post({ review: CHANGES, replies: [], previous: null });

    expect(posted).toEqual({ pull: PULL, comments: [101] });
    expect(ghCalls(gh).some((call) => call.startsWith('pr create --draft --head'))).toBe(true);
    expect(git).toHaveBeenCalledWith(['push', 'origin', BRANCH]);
    expect(ghCalls(gh).some((call) => call.includes('pulls/9/reviews'))).toBe(true);
  });

  it('pushes to the same pull request on a later round, and answers the comments first', async () => {
    const { git, gh, log } = setup();
    const post = reviewOnPull({
      job: job(),
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      log,
    });

    await post({
      review: CHANGES,
      replies: [{ finding: 1, fixed: true, text: '' }],
      previous: PREVIOUS,
    });

    const calls = ghCalls(gh);
    expect(calls.some((call) => call.startsWith('pr create'))).toBe(false);
    expect(git).toHaveBeenCalledWith(['push', 'origin', BRANCH]);
    const reply = calls.findIndex((call) => call.includes('comments/101/replies'));
    const review = calls.findIndex((call) => call.includes('pulls/9/reviews'));
    expect(reply).toBeGreaterThan(-1);
    expect(review).toBeGreaterThan(reply);
    expect(calls.some((call) => call.includes('resolveReviewThread'))).toBe(true);
  });

  it('marks the pull request ready once approved', async () => {
    const { git, gh, log } = setup();
    const post = reviewOnPull({
      job: job(),
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      log,
    });

    await post({ review: APPROVE, replies: [], previous: PREVIOUS });

    expect(ghCalls(gh)).toContain('pr ready 9');
  });

  it('leaves an approved pull request a draft with --no-merge', async () => {
    const { git, gh, log } = setup();
    const post = reviewOnPull({
      job: job(),
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: false,
      log,
    });

    await post({ review: APPROVE, replies: [], previous: PREVIOUS });

    expect(ghCalls(gh)).not.toContain('pr ready 9');
  });

  it('works on an adopted pull request: no new one, and it is not marked ready', async () => {
    const { git, gh, log } = setup();
    const post = reviewOnPull({
      job: job({ pull: PULL }),
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      log,
    });

    const posted = await post({ review: APPROVE, replies: [], previous: null });

    expect(posted?.pull).toEqual(PULL);
    expect(ghCalls(gh).some((call) => call.startsWith('pr create'))).toBe(false);
    expect(ghCalls(gh)).not.toContain('pr ready 9');
  });

  it('keeps the in-sandbox review, and logs why, when the push fails', async () => {
    const { git, gh, log } = setup({ pushFails: true });
    const post = reviewOnPull({
      job: job(),
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      log,
    });

    expect(await post({ review: CHANGES, replies: [], previous: null })).toBeNull();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('git push failed: rejected'));
    expect(ghCalls(gh).some((call) => call.includes('pulls/9/reviews'))).toBe(false);
  });

  it('keeps the in-sandbox review when the branch changes a guarded path', async () => {
    const { git, gh, log } = setup({ guarded: '.github/workflows/ci.yml\n' });
    const post = reviewOnPull({
      job: job(),
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      log,
    });

    expect(await post({ review: CHANGES, replies: [], previous: null })).toBeNull();
    expect(git).not.toHaveBeenCalledWith(['push', 'origin', BRANCH]);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('.github/workflows/ci.yml'));
  });

  it('still posts the review when marking the pull request ready fails', async () => {
    const { git, gh, log } = setup();
    gh.mockImplementation(async (args) => {
      if (args[1] === 'ready') {
        throw new Error('gh pr failed');
      }
      return args[1] === 'create' ? `${URL}\n` : '{"id":101}';
    });
    const post = reviewOnPull({
      job: job(),
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      log,
    });

    const posted = await post({ review: APPROVE, replies: [], previous: PREVIOUS });

    expect(posted).toEqual({ pull: PULL, comments: [] });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('gh pr failed'));
  });
});
