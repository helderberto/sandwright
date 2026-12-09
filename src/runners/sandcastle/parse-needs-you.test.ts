import { parseNeedsYou } from './parse-needs-you.ts';

describe('parseNeedsYou', () => {
  it('reads one criterion per line, bullets and checkboxes stripped', () => {
    const stdout =
      'Done.\n<needs-you>\n- [ ] Run it on a Mac\n- Grant the permission\n</needs-you>';
    expect(parseNeedsYou(stdout)).toEqual(['Run it on a Mac', 'Grant the permission']);
  });

  it('reads the last block', () => {
    expect(parseNeedsYou('<needs-you>a</needs-you> <needs-you>b</needs-you>')).toEqual(['b']);
  });

  it('is empty without a block or with an empty one', () => {
    expect(parseNeedsYou('Done.')).toEqual([]);
    expect(parseNeedsYou('<needs-you>  </needs-you>')).toEqual([]);
  });

  it('caps the list and each line', () => {
    const lines = Array.from({ length: 30 }, () => 'a'.repeat(900)).join('\n');
    const found = parseNeedsYou(`<needs-you>${lines}</needs-you>`);
    expect(found).toHaveLength(20);
    expect(found[0]).toHaveLength(500);
  });
});
