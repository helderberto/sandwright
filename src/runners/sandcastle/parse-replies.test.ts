import { parseReplies } from './parse-replies.ts';

describe('parseReplies', () => {
  it('reads one answer per line: fixed, or a reply with its reason', () => {
    const output = 'Done.\n<replies>\n1: fixed\n2: reply: the loop is bounded upstream\n</replies>';

    expect(parseReplies(output)).toEqual([
      { finding: 1, fixed: true, text: '' },
      { finding: 2, fixed: false, text: 'the loop is bounded upstream' },
    ]);
  });

  it('reads the last block only, and skips lines it cannot read', () => {
    const output = '<replies>1: fixed</replies>\n<replies>\nnonsense\n3: reply: no\n</replies>';

    expect(parseReplies(output)).toEqual([{ finding: 3, fixed: false, text: 'no' }]);
  });

  it('reads no replies when the block is missing', () => {
    expect(parseReplies('Done.')).toEqual([]);
  });
});
