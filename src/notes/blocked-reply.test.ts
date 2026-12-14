import type { Exec } from '#/exec';
import { findBlockedReply } from './blocked-reply.ts';
import { blockedMarker, runMarker } from './constants.ts';

const RUN = '20261207-1000-fix-login-ab12';

interface Comment {
  readonly login: string;
  readonly body: string;
}

const asked: Comment = { login: 'me', body: `${blockedMarker(RUN)}\n**Blocked**` };

const fakeGitHub = ({
  comments,
  writers = ['me', 'ana'],
}: {
  comments: readonly Comment[];
  writers?: readonly string[];
}) =>
  vi.fn<Exec>(async (args) => {
    const path = args[1] ?? '';
    if (path.endsWith('/comments')) {
      return comments.map((comment) => JSON.stringify(comment)).join('\n');
    }
    const login = /collaborators\/(.+)\/permission/.exec(path)?.[1];
    if (login === undefined) {
      throw new Error(`unexpected ${args.join(' ')}`);
    }
    if (login === 'ghost') {
      throw new Error('HTTP 404');
    }
    return writers.includes(login) ? 'write\n' : 'read\n';
  });

const find = (gh: Exec) => findBlockedReply({ gh, issue: 7 });

describe('findBlockedReply', () => {
  it("finds a writer's reply after the blocked comment, with the run it continues", async () => {
    const gh = fakeGitHub({ comments: [asked, { login: 'ana', body: 'Use blue.' }] });

    expect(await find(gh)).toEqual({ runId: RUN, reply: { author: 'ana', body: 'Use blue.' } });
  });

  it('ignores a reply from someone without write access', async () => {
    const gh = fakeGitHub({
      comments: [asked, { login: 'bob', body: 'Use red.' }, { login: 'ghost', body: 'Hi' }],
    });

    expect(await find(gh)).toBeNull();
  });

  it('ignores a reply posted before the blocked comment', async () => {
    const gh = fakeGitHub({ comments: [{ login: 'ana', body: 'Use blue.' }, asked] });

    expect(await find(gh)).toBeNull();
  });

  it("skips sandwright's own comments, and reads only the latest blocked comment", async () => {
    const later = '20261207-1100-fix-login-cd34';
    const gh = fakeGitHub({
      comments: [
        asked,
        { login: 'ana', body: 'Use blue.' },
        { login: 'me', body: `${runMarker(later)}\nWorking on this` },
        { login: 'me', body: blockedMarker(later) },
        { login: 'me', body: `${runMarker(later)}\nstill working` },
        { login: 'me', body: 'Use green.' },
      ],
    });

    expect(await find(gh)).toEqual({
      runId: later,
      reply: { author: 'me', body: 'Use green.' },
    });
  });

  it('ignores a blocked marker posted by someone without write access', async () => {
    const fake = '20261207-0900-other-ef56';
    const gh = fakeGitHub({
      comments: [
        asked,
        { login: 'bob', body: blockedMarker(fake) },
        { login: 'ana', body: 'Use blue.' },
      ],
    });

    expect(await find(gh)).toEqual({ runId: RUN, reply: { author: 'ana', body: 'Use blue.' } });
  });

  it('ignores a blocked marker whose run id is not one', async () => {
    const gh = fakeGitHub({
      comments: [
        { login: 'me', body: blockedMarker('../x/y') },
        { login: 'ana', body: 'Hi' },
      ],
    });

    expect(await find(gh)).toBeNull();
  });

  it('finds nothing on an issue with no blocked comment', async () => {
    const gh = fakeGitHub({ comments: [{ login: 'ana', body: 'Use blue.' }] });

    expect(await find(gh)).toBeNull();
  });

  it('hands back the plan a reply answers, when the comment was a plan', async () => {
    const plan: Comment = {
      login: 'me',
      body: `${blockedMarker(RUN)}\n<!-- sandwright:plan -->\n## Approach\n- add it\n<!-- /sandwright:plan -->`,
    };
    const gh = fakeGitHub({ comments: [plan, { login: 'ana', body: 'Also add tests.' }] });

    expect(await find(gh)).toEqual({
      runId: RUN,
      reply: { author: 'ana', body: 'Also add tests.' },
      plan: '## Approach\n- add it',
    });
  });
});
