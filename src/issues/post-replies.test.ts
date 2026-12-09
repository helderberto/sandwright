import type { Exec } from '#/exec';
import type { PostedReview } from '#/shared';
import { postReplies } from './post-replies.ts';

const SECRET = ['sk', 'live', 'f'.repeat(24)].join('_');
const POSTED: PostedReview = {
  pull: { number: 9, url: 'https://github.com/me/app/pull/9', branch: 'sandwright/9-a' },
  comments: [101, 102, null],
};
const THREADS = JSON.stringify({
  data: {
    repository: {
      pullRequest: {
        reviewThreads: {
          nodes: [
            { id: 'T-other', comments: { nodes: [{ databaseId: 555 }] } },
            { id: 'T-101', comments: { nodes: [{ databaseId: 101 }] } },
            { id: 'T-102', comments: { nodes: [{ databaseId: 102 }] } },
          ],
        },
      },
    },
  },
});

const ghFake = () =>
  vi.fn<Exec>(async (args) => (args.some((arg) => arg.startsWith('query=query')) ? THREADS : '{}'));
const calls = (gh: ReturnType<typeof ghFake>) => gh.mock.calls.map(([args]) => args.join(' '));

describe('postReplies', () => {
  it('replies in the thread of each comment, as the author', async () => {
    const gh = ghFake();

    await postReplies({
      gh,
      previous: POSTED,
      replies: [
        { finding: 1, fixed: true, text: '' },
        { finding: 2, fixed: false, text: 'The loop is bounded upstream' },
      ],
      secrets: [],
    });

    expect(calls(gh)).toContain(
      'api --method POST repos/{owner}/{repo}/pulls/9/comments/101/replies -f body=**Author (agent):** Fixed.',
    );
    expect(calls(gh)).toContain(
      'api --method POST repos/{owner}/{repo}/pulls/9/comments/102/replies -f body=**Author (agent):** The loop is bounded upstream',
    );
  });

  it('resolves the threads that were fixed, and only those', async () => {
    const gh = ghFake();

    await postReplies({
      gh,
      previous: POSTED,
      replies: [
        { finding: 1, fixed: true, text: '' },
        { finding: 2, fixed: false, text: 'No' },
      ],
      secrets: [],
    });

    const resolved = calls(gh).filter((call) => call.includes('resolveReviewThread'));
    expect(resolved).toHaveLength(1);
    expect(resolved[0]).toContain('id=T-101');
  });

  it('skips a reply to a finding that has no comment, or that does not exist', async () => {
    const gh = ghFake();

    await postReplies({
      gh,
      previous: POSTED,
      replies: [
        { finding: 3, fixed: true, text: '' },
        { finding: 9, fixed: true, text: '' },
      ],
      secrets: [],
    });

    expect(gh).not.toHaveBeenCalled();
  });

  it('masks secrets in a reply', async () => {
    const gh = ghFake();

    await postReplies({
      gh,
      previous: POSTED,
      replies: [{ finding: 2, fixed: false, text: `It uses ${SECRET} on purpose` }],
      secrets: [SECRET],
    });

    expect(JSON.stringify(gh.mock.calls)).not.toContain(SECRET);
  });
});
