import { isProcessAlive } from './is-process-alive.ts';

const failWith = (code: string) => () => {
  throw Object.assign(new Error(code), { code });
};

describe('isProcessAlive', () => {
  it('is true for this process', () => {
    expect(isProcessAlive(process.pid)).toBe(true);
  });

  it('is false when no process has the pid', () => {
    vi.spyOn(process, 'kill').mockImplementation(failWith('ESRCH'));

    expect(isProcessAlive(4242)).toBe(false);
  });

  it("is true for another user's process, which it may not signal", () => {
    vi.spyOn(process, 'kill').mockImplementation(failWith('EPERM'));

    expect(isProcessAlive(4242)).toBe(true);
  });

  it('is false for a zombie, which still answers signal 0', () => {
    vi.spyOn(process, 'kill').mockImplementation(() => true);

    expect(isProcessAlive(4242, { processState: () => 'Z+\n' })).toBe(false);
  });

  it('is true for a running process', () => {
    vi.spyOn(process, 'kill').mockImplementation(() => true);

    expect(isProcessAlive(4242, { processState: () => 'S\n' })).toBe(true);
  });

  it('is true when ps has nothing to say', () => {
    vi.spyOn(process, 'kill').mockImplementation(() => true);

    expect(isProcessAlive(4242, { processState: () => '' })).toBe(true);
  });
});
