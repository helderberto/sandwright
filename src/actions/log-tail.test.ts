import { logTail } from './log-tail.ts';

describe('logTail', () => {
  it('keeps the last meaningful lines, joined', () => {
    const log = [
      'starting',
      '',
      'Error: ENOENT copyfile a b',
      '    at foo (x.ts:1:1)',
      'Node.js v24',
    ].join('\n');

    expect(logTail(log)).toBe('starting Error: ENOENT copyfile a b');
  });

  it('trims to the last 300 characters', () => {
    expect(logTail('x'.repeat(500))).toHaveLength(300);
  });

  it('is empty for an empty log', () => {
    expect(logTail('\n \n')).toBe('');
  });
});
