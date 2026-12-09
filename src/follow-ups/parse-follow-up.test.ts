import { followUpMarker } from './constants.ts';
import { parseFollowUp } from './parse-follow-up.ts';
import type { RawIssue } from './types.ts';

const body = [
  '## Criteria only a person can check',
  '',
  '- [x] Run it on a Mac',
  '- [ ] Read the copy',
  'Pull request: https://github.com/me/app/pull/9\nOriginal issue: #670',
  followUpMarker('run-1'),
  'Built by sandwright.',
].join('\n');

const issue: RawIssue = {
  number: 12,
  title: 'Check by hand: Sort (#670)',
  url: 'https://github.com/me/app/issues/12',
  body,
  comments: [{ id: 'C1', author: { login: 'me' }, body: 'fail: broken' }],
};

describe('parseFollowUp', () => {
  it('reads the checklist, the run, the pull request and the original issue', () => {
    expect(parseFollowUp(issue)).toEqual({
      number: 12,
      title: 'Check by hand: Sort (#670)',
      url: 'https://github.com/me/app/issues/12',
      runId: 'run-1',
      pr: 'https://github.com/me/app/pull/9',
      original: 670,
      criteria: [
        { text: 'Run it on a Mac', done: true },
        { text: 'Read the copy', done: false },
      ],
      comments: [{ id: 'C1', author: 'me', body: 'fail: broken' }],
    });
  });

  it('leaves the run empty when the body names none, and a deleted author blank', () => {
    const old = parseFollowUp({
      ...issue,
      body: body.replace(followUpMarker('run-1'), ''),
      comments: [{ id: 'C2', author: null, body: 'hi' }],
    });

    expect(old?.runId).toBeNull();
    expect(old?.comments[0]?.author).toBe('');
  });

  it('is null for an issue sandwright did not write', () => {
    expect(parseFollowUp({ ...issue, body: 'Please check the login by hand' })).toBeNull();
  });
});
