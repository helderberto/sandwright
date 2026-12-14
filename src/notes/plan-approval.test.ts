import type { Exec } from '#/exec';
import { blockedMarker } from './constants.ts';
import { findPlanApproval } from './plan-approval.ts';

const RUN = '20261207-1000-fix-login-ab12';
const PLAN_BODY = `${blockedMarker(RUN)}\n<!-- sandwright:plan -->\n## Approach\n- add it\n<!-- /sandwright:plan -->`;
const PLAN = { id: 55, login: 'me', body: PLAN_BODY };

const fakeGitHub = ({
  comments = [PLAN],
  reactors = [],
  labeledBy = [],
  owner = 'me',
}: {
  comments?: readonly { id: number; login: string; body: string }[];
  reactors?: readonly string[];
  labeledBy?: readonly string[];
  owner?: string;
}) =>
  vi.fn<Exec>(async (args) => {
    const path = args[1] ?? '';
    if (path.endsWith('/issues/7/comments')) {
      return comments.map((comment) => JSON.stringify(comment)).join('\n');
    }
    if (path.includes('/collaborators/')) {
      return 'write\n';
    }
    if (path.endsWith('/reactions')) {
      return reactors.join('\n');
    }
    if (path.endsWith('/events')) {
      return labeledBy.join('\n');
    }
    if (path === 'repos/{owner}/{repo}') {
      return `${owner}\n`;
    }
    throw new Error(`unexpected ${args.join(' ')}`);
  });

const find = (gh: Exec) => findPlanApproval({ gh, issue: 7, label: 'plan-ok' });

describe('findPlanApproval', () => {
  it("finds the owner's reaction on the plan comment, with the plan and its run", async () => {
    const gh = fakeGitHub({ reactors: ['bob', 'me'] });

    expect(await find(gh)).toEqual({
      runId: RUN,
      plan: '## Approach\n- add it',
      approver: 'me',
      byLabel: false,
    });
    expect(gh).toHaveBeenCalledWith(
      expect.arrayContaining(['repos/{owner}/{repo}/issues/comments/55/reactions']),
    );
  });

  it("finds the owner's plan-ok label", async () => {
    const gh = fakeGitHub({ labeledBy: ['labeled me'] });

    expect(await find(gh)).toMatchObject({ runId: RUN, approver: 'me', byLabel: true });
  });

  it('ignores a label taken off since, even on a later page of events', async () => {
    const gh = fakeGitHub({ labeledBy: ['labeled me', 'unlabeled me'] });

    expect(await find(gh)).toBeNull();
  });

  it('ignores a reaction or a label from anyone but the owner', async () => {
    const gh = fakeGitHub({ reactors: ['ana', 'bob'], labeledBy: ['labeled ana'] });

    expect(await find(gh)).toBeNull();
  });

  it('finds nothing when the latest blocked comment is a question, not a plan', async () => {
    const gh = fakeGitHub({ comments: [{ id: 1, login: 'me', body: blockedMarker(RUN) }] });

    expect(await find(gh)).toBeNull();
    expect(gh).not.toHaveBeenCalledWith(expect.arrayContaining(['repos/{owner}/{repo}']));
  });

  it('reads only the latest plan', async () => {
    const later = '20261207-1100-fix-login-cd34';
    const gh = fakeGitHub({
      comments: [PLAN, { id: 56, login: 'me', body: PLAN_BODY.replaceAll(RUN, later) }],
      reactors: ['me'],
    });

    expect(await find(gh)).toMatchObject({ runId: later });
    expect(gh).toHaveBeenCalledWith(
      expect.arrayContaining(['repos/{owner}/{repo}/issues/comments/56/reactions']),
    );
  });
});
