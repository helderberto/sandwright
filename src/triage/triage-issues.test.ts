import type { Exec } from '#/exec';
import { fakeExec } from '#/test-support';
import { COMMENT_MARKER } from './constants.ts';
import { formatResult, triageIssues } from './triage-issues.ts';

const LIST = 'issue list --state open --limit 300 --json number,title,body,labels,author,comments';
const OWNER = 'repo view --json owner --jq .owner.login';

const issue = (number: number, login: string) => ({
  number,
  title: `Issue ${number}`,
  body: 'Body',
  labels: [],
  author: { login },
  comments: [],
});

const reads: Readonly<Record<string, string>> = {
  [LIST]: JSON.stringify([issue(1, 'me'), issue(2, 'stranger'), issue(3, 'friend')]),
  [OWNER]: 'me\n',
};

const decision = (verdict: string) =>
  `<triage-decision>${JSON.stringify({ verdict, reason: `Because ${verdict}` })}</triage-decision>`;

// Issue 1 is ready, 2 is ready but by a stranger, 3 needs a person.
const ask = vi.fn(async (prompt: string) => {
  if (prompt.includes('Issue 3')) {
    return decision('hitl');
  }
  return decision('agent-ready');
});

describe('triageIssues', () => {
  it('labels and comments with gh, the label only for the owner and trusted authors', async () => {
    const gh = vi.fn<Exec>(async (args) => reads[args.join(' ')] ?? '');

    const results = await triageIssues({
      tools: { gh, ask },
      options: { trustedAuthors: ['friend'], dryRun: false },
    });

    expect(results.map(({ action }) => action.label)).toEqual(['agent-ready', null, 'hitl']);
    const writes = gh.mock.calls.map(([args]) => args.slice(0, 4)).slice(2);
    expect(writes).toEqual([
      ['issue', 'edit', '1', '--add-label'],
      ['issue', 'comment', '2', '--body'],
      ['issue', 'edit', '3', '--add-label'],
      ['issue', 'comment', '3', '--body'],
    ]);
    expect(gh).toHaveBeenCalledWith(['issue', 'edit', '1', '--add-label', 'agent-ready']);
    expect(gh).toHaveBeenCalledWith(['issue', 'edit', '3', '--add-label', 'hitl']);
  });

  it('with dryRun, decides without touching GitHub', async () => {
    const gh = fakeExec(reads);

    const results = await triageIssues({
      tools: { gh, ask },
      options: { trustedAuthors: ['friend'], dryRun: true },
    });

    expect(results).toHaveLength(3);
    expect(gh.mock.calls.map(([args]) => args.join(' ')).toSorted()).toEqual([LIST, OWNER]);
  });
});

describe('formatResult', () => {
  it('says what triage does to an issue, and why', () => {
    expect(
      formatResult({
        issue: { number: 2, title: 'Sort', body: '', author: 'stranger' },
        decision: { verdict: 'agent-ready', reason: 'Clear' },
        action: { label: null, comment: `${COMMENT_MARKER}\nsuggests` },
      }),
    ).toBe('#2 Sort (by stranger): agent-ready, comment only. Clear');
    expect(
      formatResult({
        issue: { number: 3, title: 'Pay', body: '', author: 'me' },
        decision: { verdict: 'hitl', reason: 'Make the account' },
        action: { label: 'hitl', comment: 'c' },
      }),
    ).toBe('#3 Pay (by me): hitl, label hitl and comment. Make the account');
  });
});
