import { warnOnce } from './warn-once.ts';

describe('warnOnce', () => {
  it('prints a message once per key', () => {
    const write = vi.spyOn(process.stderr, 'write').mockReturnValue(true);

    warnOnce({ key: 'a', message: 'first' });
    warnOnce({ key: 'a', message: 'first' });
    warnOnce({ key: 'b', message: 'second' });

    expect(write.mock.calls.map(([text]) => text)).toEqual([
      'sandwright: first\n',
      'sandwright: second\n',
    ]);
  });
});
