import type { Exec } from '#/exec';
import { createIssue } from './create-issue.ts';

describe('createIssue', () => {
  it('creates the issue with its title, label and body, and returns its number', async () => {
    const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/issues/42\n');

    const number = await createIssue({ gh, title: 'Flaky', label: 'flaky', body: 'text' });

    expect(number).toBe(42);
    expect(gh).toHaveBeenCalledWith([
      'issue',
      'create',
      '--title',
      'Flaky',
      '--label',
      'flaky',
      '--body',
      'text',
    ]);
  });

  it('throws when gh names no issue', async () => {
    const gh = vi.fn<Exec>(async () => 'nothing here\n');

    await expect(createIssue({ gh, title: 't', label: 'l', body: 'b' })).rejects.toThrow(
      'gh issue create gave no issue number: nothing here',
    );
  });
});
