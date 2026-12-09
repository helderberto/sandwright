import { parseRevert } from './parse-revert.ts';

const revert = {
  url: 'https://github.com/me/app/pull/9',
  reason: 'npm test failed',
  at: '2026-12-05T10:00:00.000Z',
};

describe('parseRevert', () => {
  it('reads a revert', () => {
    expect(parseRevert(revert)).toEqual(revert);
  });

  it.each([undefined, null, 'x', { url: 'u' }, { ...revert, at: 3 }])(
    'reads %j as none',
    (value) => {
      expect(parseRevert(value)).toBeNull();
    },
  );
});
