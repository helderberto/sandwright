import { fragmentOf } from './fragment.ts';

describe('fragmentOf', () => {
  it('takes the section from the file name and makes the text a list item', () => {
    expect(fragmentOf({ name: '41-fixed.md', text: 'A crash.\n' })).toEqual({
      section: 'Fixed',
      text: '- A crash.',
    });
  });

  it('keeps text that is already a list', () => {
    expect(fragmentOf({ name: 'my-branch-added.md', text: '- One.\n- Two.\n' })).toEqual({
      section: 'Added',
      text: '- One.\n- Two.',
    });
  });

  it('refuses a name without a Keep a Changelog section', () => {
    expect(() => fragmentOf({ name: '41-notes.md', text: 'A crash.' })).toThrow(
      'changes/41-notes.md must be named <issue or branch>-<section>.md',
    );
  });
});
