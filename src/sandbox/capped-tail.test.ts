import { appendTail } from './capped-tail.ts';

describe('appendTail', () => {
  it('keeps text under the cap whole', () => {
    expect(appendTail({ tail: 'ab', chunk: 'cd', cap: 10 })).toBe('abcd');
  });

  it('keeps only the last bytes once past the cap', () => {
    expect(appendTail({ tail: 'abcd', chunk: 'efgh', cap: 5 })).toBe('defgh');
  });

  it('keeps the tail of a chunk bigger than the cap', () => {
    expect(appendTail({ tail: '', chunk: 'abcdefgh', cap: 3 })).toBe('fgh');
  });
});
