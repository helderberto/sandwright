import { fakeExec } from './fake-exec.ts';

describe('fakeExec', () => {
  it('answers the arguments it knows, and fails on any other', async () => {
    const git = fakeExec({ 'rev-parse HEAD': 'abc\n' });

    await expect(git(['rev-parse', 'HEAD'])).resolves.toBe('abc\n');
    await expect(git(['push'])).rejects.toThrow('push failed');
  });
});
