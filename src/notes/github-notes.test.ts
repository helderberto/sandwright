import { fakeExec } from '#/test-support';
import {
  editComment,
  findComment,
  postComment,
  readOwnComment,
  updatePullNotes,
} from './github-notes.ts';

const COMMENTS = 'repos/{owner}/{repo}/issues/7/comments';

describe('findComment', () => {
  it('finds the comment holding the marker, by its id', async () => {
    const gh = fakeExec({
      [`api ${COMMENTS} --paginate --jq .[] | select(.body | contains("<!-- m -->")) | .id`]:
        '41\n',
    });

    await expect(findComment({ gh, at: { issue: 7, marker: '<!-- m -->' } })).resolves.toBe('41');
  });

  it('is null when none holds it', async () => {
    const gh = fakeExec({
      [`api ${COMMENTS} --paginate --jq .[] | select(.body | contains("<!-- m -->")) | .id`]: '',
    });

    await expect(findComment({ gh, at: { issue: 7, marker: '<!-- m -->' } })).resolves.toBeNull();
  });
});

describe('readOwnComment', () => {
  const query = `api ${COMMENTS} --paginate --jq .[] | select(.body | startswith("<!-- m -->")) | {id, body} | tojson`;

  it('reads the id and body of a comment that starts with the marker', async () => {
    const gh = fakeExec({
      [query]: `${JSON.stringify({ id: 41, body: '<!-- m -->\nline' })}\n`,
    });

    await expect(readOwnComment({ gh, at: { issue: 7, marker: '<!-- m -->' } })).resolves.toEqual({
      id: '41',
      body: '<!-- m -->\nline',
    });
  });

  it('is null when no comment starts with it', async () => {
    const gh = fakeExec({ [query]: '' });

    await expect(
      readOwnComment({ gh, at: { issue: 7, marker: '<!-- m -->' } }),
    ).resolves.toBeNull();
  });
});

describe('postComment', () => {
  it('posts a new comment and gives its id', async () => {
    const gh = fakeExec({ [`api ${COMMENTS} -f body=hello --jq .id`]: '42\n' });

    await expect(postComment({ gh, at: { issue: 7, body: 'hello' } })).resolves.toBe('42');
  });
});

describe('editComment', () => {
  it('edits the comment in place', async () => {
    const gh = fakeExec({
      'api -X PATCH repos/{owner}/{repo}/issues/comments/42 -f body=hello --silent': '',
    });

    await editComment({ gh, at: { id: '42', body: 'hello' } });

    expect(gh).toHaveBeenCalledOnce();
  });
});

describe('updatePullNotes', () => {
  it("replaces the Notes section in the pull request's body", async () => {
    const gh = fakeExec({
      'pr view https://github.com/o/r/pull/9 --json body --jq .body': 'Closes #7\n',
      'pr edit https://github.com/o/r/pull/9 --body Closes #7\n\nnotes': '',
    });

    await updatePullNotes({ gh, at: { url: 'https://github.com/o/r/pull/9', section: 'notes' } });

    expect(gh).toHaveBeenLastCalledWith([
      'pr',
      'edit',
      'https://github.com/o/r/pull/9',
      '--body',
      'Closes #7\n\nnotes',
    ]);
  });
});
