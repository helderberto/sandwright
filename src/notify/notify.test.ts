import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { notify } from './notify.ts';
import { notifierApp } from './notifier-app.ts';

vi.mock('node:child_process', () => ({ execFile: vi.fn() }));
vi.mock('node:fs', () => ({ existsSync: vi.fn() }));

const notice = { title: 'sandwright · shop', body: '1 merged' };

describe('notify', () => {
  it('sends through the notifier app when it is built', () => {
    vi.spyOn(process, 'platform', 'get').mockReturnValue('darwin');
    vi.mocked(existsSync).mockReturnValue(true);

    notify(notice);

    expect(existsSync).toHaveBeenCalledWith(notifierApp(homedir()));
    expect(execFile).toHaveBeenCalledWith(
      'open',
      ['-n', '-g', '-a', notifierApp(homedir()), '--args', notice.title, notice.body],
      expect.any(Function),
    );
  });

  it('falls back to osascript without it', () => {
    vi.spyOn(process, 'platform', 'get').mockReturnValue('darwin');
    vi.mocked(existsSync).mockReturnValue(false);

    notify(notice);

    expect(vi.mocked(execFile).mock.calls[0]?.[0]).toBe('osascript');
  });

  it('sends nothing where no sender exists', () => {
    vi.spyOn(process, 'platform', 'get').mockReturnValue('win32');
    vi.mocked(existsSync).mockReturnValue(false);

    notify(notice);

    expect(execFile).not.toHaveBeenCalled();
  });
});
