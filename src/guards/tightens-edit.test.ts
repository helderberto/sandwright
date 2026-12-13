import { tightensEdit } from './tightens-edit.ts';

const current = JSON.stringify(
  { 'a.ts': { 'no-x': { count: 2 } }, 'b.ts': { 'no-y': { count: 3 } } },
  null,
  2,
);
const FILE = '/w/repo/eslint-suppressions.json';

describe('tightensEdit', () => {
  it('allows a write that removes an entry', () => {
    const content = JSON.stringify({ 'a.ts': { 'no-x': { count: 2 } } });

    expect(tightensEdit({ input: { file_path: FILE, content }, current })).toBe(true);
  });

  it('refuses a write that adds an entry', () => {
    const content = JSON.stringify({ ...JSON.parse(current), 'c.ts': { 'no-z': { count: 1 } } });

    expect(tightensEdit({ input: { file_path: FILE, content }, current })).toBe(false);
  });

  it('refuses any edit when the current file is unknown', () => {
    expect(tightensEdit({ input: { file_path: FILE, content: '{}' } })).toBe(false);
  });

  it('allows an edit that lowers a count', () => {
    const input = { file_path: FILE, old_string: '"count": 2', new_string: '"count": 1' };

    expect(tightensEdit({ input, current })).toBe(true);
  });

  it('refuses an edit that raises a count', () => {
    const input = { file_path: FILE, old_string: '"count": 2', new_string: '"count": 3' };

    expect(tightensEdit({ input, current })).toBe(false);
  });

  it('refuses an edit whose old text is not in the file', () => {
    const input = { file_path: FILE, old_string: '"count": 9', new_string: '"count": 1' };

    expect(tightensEdit({ input, current })).toBe(false);
  });

  it('refuses an edit whose old text occurs more than once', () => {
    const input = { file_path: FILE, old_string: '"count"', new_string: '"count"' };

    expect(tightensEdit({ input, current })).toBe(false);
  });

  it('refuses an edit with an empty old text', () => {
    const input = { file_path: FILE, old_string: '', new_string: '{}' };

    expect(tightensEdit({ input, current })).toBe(false);
  });

  it('refuses a replace-all edit', () => {
    const input = {
      file_path: FILE,
      old_string: '"count": 2',
      new_string: '"count": 1',
      replace_all: true,
    };

    expect(tightensEdit({ input, current })).toBe(false);
  });

  it('allows a multi-edit whose steps build on each other and end up tighter', () => {
    const input = {
      file_path: FILE,
      edits: [
        { old_string: '"count": 2', new_string: '"count": 9' },
        { old_string: '"count": 9', new_string: '"count": 1' },
      ],
    };

    expect(tightensEdit({ input, current })).toBe(true);
  });

  it('refuses a multi-edit that tightens one entry and loosens another', () => {
    const input = {
      file_path: FILE,
      edits: [
        { old_string: '"count": 2', new_string: '"count": 1' },
        { old_string: '"count": 3', new_string: '"count": 4' },
      ],
    };

    expect(tightensEdit({ input, current })).toBe(false);
  });

  it('refuses a multi-edit with a replace-all step', () => {
    const input = {
      file_path: FILE,
      edits: [{ old_string: '"no-x"', new_string: '"no-w"', replace_all: true }],
    };

    expect(tightensEdit({ input, current })).toBe(false);
  });

  it('refuses a call with neither content nor edits', () => {
    expect(tightensEdit({ input: { file_path: FILE }, current })).toBe(false);
  });
});
