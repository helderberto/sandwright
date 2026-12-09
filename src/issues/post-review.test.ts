import type { Exec } from '#/exec';
import type { Review } from '#/shared';
import { postFindings } from './post-review.ts';

const PULL = { number: 9, url: 'https://github.com/me/app/pull/9', branch: 'sandwright/9-a' };
const SECRET = ['sk', 'live', 'f'.repeat(24)].join('_');

const CHANGES: Review = {
  verdict: 'changes',
  findings: [
    { file: 'src/a.ts', line: 12, problem: 'Off by one in the loop' },
    { file: 'src/b.ts', line: null, problem: 'No test for the empty case' },
  ],
};

const git = vi.fn<Exec>(async () => 'abc123\n');

const fieldsOf = (call: readonly string[]) =>
  Object.fromEntries(
    call.flatMap((arg, i) => {
      const next = call[i + 1];
      if ((arg !== '-f' && arg !== '-F') || next === undefined) {
        return [];
      }
      return [[next.slice(0, next.indexOf('=')), next.slice(next.indexOf('=') + 1)]];
    }),
  );

describe('postFindings', () => {
  it('posts a finding with a line as a comment on that file and line, and returns its id', async () => {
    const gh = vi.fn<Exec>(async (args) => (args[3]?.endsWith('/comments') ? '{"id":101}' : '{}'));

    const posted = await postFindings({
      tools: { gh, git },
      run: { pull: PULL, review: CHANGES, secrets: [] },
    });

    const [call] = gh.mock.calls[0] ?? [];
    expect(call?.slice(0, 4)).toEqual([
      'api',
      '--method',
      'POST',
      'repos/{owner}/{repo}/pulls/9/comments',
    ]);
    expect(fieldsOf(call ?? [])).toEqual({
      body: '**Reviewer (agent):** Off by one in the loop',
      commit_id: 'abc123',
      path: 'src/a.ts',
      line: '12',
      side: 'RIGHT',
    });
    expect(posted).toEqual({ pull: PULL, comments: [101, null] });
  });

  it('puts a finding with no line into the review body, and requests changes', async () => {
    const gh = vi.fn<Exec>(async () => '{"id":101}');

    await postFindings({ tools: { gh, git }, run: { pull: PULL, review: CHANGES, secrets: [] } });

    const review = fieldsOf(gh.mock.calls.at(-1)?.[0] ?? []);
    expect(gh.mock.calls.at(-1)?.[0]).toContain('repos/{owner}/{repo}/pulls/9/reviews');
    expect(review.event).toBe('REQUEST_CHANGES');
    expect(review.body).toBe(
      '**Reviewer (agent):** changes requested.\n\n- `src/b.ts`: No test for the empty case',
    );
  });

  it('puts a line GitHub refuses, outside the diff, into the review body too', async () => {
    const gh = vi.fn<Exec>(async (args) => {
      if (args[3]?.endsWith('/comments')) {
        throw new Error('gh api failed: 422 Unprocessable Entity');
      }
      return '{}';
    });

    const posted = await postFindings({
      tools: { gh, git },
      run: { pull: PULL, review: CHANGES, secrets: [] },
    });

    expect(posted.comments).toEqual([null, null]);
    expect(fieldsOf(gh.mock.calls.at(-1)?.[0] ?? []).body).toContain('`src/a.ts:12`: Off by one');
  });

  it('approves with an approve verdict', async () => {
    const gh = vi.fn<Exec>(async () => '{}');

    await postFindings({
      tools: { gh, git },
      run: { pull: PULL, review: { verdict: 'approve', findings: [] }, secrets: [] },
    });

    const review = fieldsOf(gh.mock.calls.at(-1)?.[0] ?? []);
    expect(review.event).toBe('APPROVE');
    expect(review.body).toBe('**Reviewer (agent):** approved.');
  });

  it('falls back to a plain comment review when GitHub refuses the verdict, as on your own pull request', async () => {
    const gh = vi.fn<Exec>(async (args) => {
      if (args.includes('event=APPROVE')) {
        throw new Error('gh api failed: 422 Can not approve your own pull request');
      }
      return '{}';
    });

    await postFindings({
      tools: { gh, git },
      run: { pull: PULL, review: { verdict: 'approve', findings: [] }, secrets: [] },
    });

    expect(fieldsOf(gh.mock.calls.at(-1)?.[0] ?? []).event).toBe('COMMENT');
  });

  it('masks secrets in what it posts', async () => {
    const gh = vi.fn<Exec>(async () => '{"id":1}');
    const leaky: Review = {
      verdict: 'changes',
      findings: [{ file: 'a.ts', line: 1, problem: `Token ${SECRET} is logged` }],
    };

    await postFindings({
      tools: { gh, git },
      run: { pull: PULL, review: leaky, secrets: [SECRET] },
    });

    expect(JSON.stringify(gh.mock.calls)).not.toContain(SECRET);
  });
});
