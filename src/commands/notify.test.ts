import { execFile } from 'node:child_process';
import { notify } from './notify.ts';

vi.mock('node:child_process', () => ({ execFile: vi.fn() }));

describe('notify', () => {
  it('shows a macOS notification titled sandwright', () => {
    notify('2 of 3 runs finished');

    expect(execFile).toHaveBeenCalledWith(
      'osascript',
      ['-e', 'display notification "2 of 3 runs finished" with title "sandwright"'],
      expect.any(Function),
    );
  });
});
