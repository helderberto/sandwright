import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { fakeExec } from '#/test-support';
import { COMMENT_MARKER } from './constants.ts';
import type { AskAgent } from './types.ts';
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
  `<triage-decision>${JSON.stringify({ verdict, reason: `Because ${verdict}`, priority: 'high' })}</triage-decision>`;

// Issue 1 is ready, 2 is ready but by a stranger, 3 needs a person.
const ask = vi.fn(async (prompt: string) => {
  if (prompt.includes('Issue 3')) {
    return decision('human');
  }
  return decision('ready');
});

describe('triageIssues', () => {
  it('labels and comments with gh, the label only for the owner and trusted authors', async () => {
    const gh = vi.fn<Exec>(async (args) => reads[args.join(' ')] ?? '');

    const results = await triageIssues({
      tools: { gh, ask },
      options: { trustedAuthors: ['friend'], labels: DEFAULT_LABEL_NAMES, dryRun: false },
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
    expect(gh.mock.calls.flat(2).filter((arg) => arg.includes('priority'))).toEqual([]);
  });

  it('with dryRun, decides without touching GitHub', async () => {
    const gh = fakeExec(reads);

    const results = await triageIssues({
      tools: { gh, ask },
      options: { trustedAuthors: ['friend'], labels: DEFAULT_LABEL_NAMES, dryRun: true },
    });

    expect(results).toHaveLength(3);
    expect(gh.mock.calls.map(([args]) => args.join(' ')).toSorted()).toEqual([LIST, OWNER]);
  });
});

describe('triageIssues questions and criteria', () => {
  const unclear = (extra: object) =>
    `<triage-decision>${JSON.stringify({ verdict: 'unclear', reason: 'What does sorted mean?', ...extra })}</triage-decision>`;
  const list = (comments: unknown[]): Readonly<Record<string, string>> => ({
    [LIST]: JSON.stringify([{ ...issue(5, 'me'), comments }]),
    [OWNER]: 'me\n',
  });
  const written = (gh: ReturnType<typeof vi.fn<Exec>>) =>
    gh.mock.calls.map(([args]) => args.join(' ')).join('\n');

  it('asks questions on an issue without testable criteria, and never suggests agent-ready', async () => {
    const gh = vi.fn<Exec>(async (args) => list([])[args.join(' ')] ?? '');

    const results = await triageIssues({
      tools: { gh, ask: async () => unclear({}) },
      options: { trustedAuthors: [], labels: DEFAULT_LABEL_NAMES, dryRun: false },
    });

    expect(results[0]?.action.label).toBeNull();
    expect(written(gh)).toContain('What does sorted mean?');
    expect(written(gh)).not.toContain('agent-ready');
  });

  it('proposes criteria once the questions are answered', async () => {
    const comments = [
      { body: `${COMMENT_MARKER}\nQuestions: what does sorted mean?`, author: { login: 'me' } },
      { body: 'Ascending by name.', author: { login: 'me' } },
    ];
    const gh = vi.fn<Exec>(async (args) => list(comments)[args.join(' ')] ?? '');
    const ask = vi.fn<AskAgent>(async () => unclear({ criteria: ['Sorts by name, ascending'] }));

    await triageIssues({
      tools: { gh, ask },
      options: { trustedAuthors: [], labels: DEFAULT_LABEL_NAMES, dryRun: false },
    });

    expect(ask.mock.calls[0]?.[0]).toContain('me: Ascending by name.');
    expect(written(gh)).toContain('- [ ] Sorts by name, ascending');
  });
});

describe('formatResult', () => {
  it('says what triage does to an issue, and why', () => {
    expect(
      formatResult({
        issue: { number: 2, title: 'Sort', body: '', author: 'stranger', answers: [] },
        decision: { verdict: 'ready', reason: 'Clear' },
        action: { label: null, comment: `${COMMENT_MARKER}\nsuggests` },
      }),
    ).toBe('#2 Sort (by stranger): ready, comment only. Clear');
    expect(
      formatResult({
        issue: { number: 3, title: 'Pay', body: '', author: 'me', answers: [] },
        decision: { verdict: 'human', reason: 'Make the account' },
        action: { label: 'hitl', comment: 'c' },
      }),
    ).toBe('#3 Pay (by me): human, label hitl and comment. Make the account');
  });

  it('mentions a suggested priority, which it never sets', () => {
    expect(
      formatResult({
        issue: { number: 4, title: 'Crash', body: '', author: 'me', answers: [] },
        decision: { verdict: 'ready', reason: 'Clear', priority: 'high' },
        action: { label: 'agent-ready', comment: null },
      }),
    ).toBe(
      '#4 Crash (by me): ready, label agent-ready. Clear Suggests high priority: add that label yourself if you agree.',
    );
  });
});
