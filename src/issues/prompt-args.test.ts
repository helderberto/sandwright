import { issuePromptArgs } from './prompt-args.ts';

const issue = {
  number: 670,
  title: 'Businesses sort in the API',
  body: 'Do it',
  url: 'https://github.com/me/app/issues/670',
  parent: 669,
  areas: [],
};

describe('issuePromptArgs', () => {
  it('gives the prompt the issue and its spec with comments', () => {
    const spec = { number: 669, title: 'Sortable tables', body: 'Spec body', comments: ['A', 'B'] };

    expect(issuePromptArgs({ issue, spec })).toEqual({
      ISSUE_NUMBER: '670',
      ISSUE_TITLE: 'Businesses sort in the API',
      ISSUE_BODY: 'Do it',
      SPEC: '#669 Sortable tables\n\nSpec body\n\n### Comments on the spec\n\nA\n\n---\n\nB',
    });
  });

  it('says so when the issue has no spec', () => {
    expect(issuePromptArgs({ issue: { ...issue, parent: null }, spec: null }).SPEC).toBe(
      'This issue has no parent spec.',
    );
  });
});
