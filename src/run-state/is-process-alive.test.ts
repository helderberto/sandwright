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
});
