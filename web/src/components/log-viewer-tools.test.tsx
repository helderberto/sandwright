import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { LogViewer } from './log-viewer';

// happy-dom has no scrollTo, which Latest calls to jump to the end.
beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { value: vi.fn(), configurable: true });
});

const LINES = ['Reading the code.', 'warning: slow disk', 'Error: boom'];

const renderViewer = (onFollowChange: (follow: boolean) => void = () => undefined) =>
  render(
    <LogViewer
      run={makeRun({ status: 'running', finishedAt: null })}
      log={{ lines: LINES, failed: false }}
      follow={false}
      onFollowChange={onFollowChange}
    />,
  );

describe('log tools', () => {
  describe('Level filter', () => {
    it('keeps only the lines of the chosen level', async () => {
      const { user } = renderViewer();
      await screen.findByText(/Reading the code/);

      await user.selectOptions(screen.getByRole('combobox', { name: 'Level' }), 'warning');

      expect(screen.getByText('warning: slow disk')).toBeDefined();
      expect(screen.queryByText(/Reading the code/)).toBeNull();
      expect(screen.queryByText(/Error: boom/)).toBeNull();
    });
  });

  describe('Wrap', () => {
    it('toggles wrapping of long lines', async () => {
      const { user } = renderViewer();
      const wrap = screen.getByRole('button', { name: 'Wrap' });

      expect(wrap.getAttribute('aria-pressed')).toBe('false');
      expect(screen.getByRole('log').className).not.toContain('wrap-lines');

      await user.click(wrap);

      expect(wrap.getAttribute('aria-pressed')).toBe('true');
      expect(screen.getByRole('log').className).toContain('wrap-lines');
    });
  });

  describe('Latest', () => {
    it('turns Follow back on', async () => {
      const onFollowChange = vi.fn();
      const { user } = renderViewer(onFollowChange);

      await user.click(screen.getByRole('button', { name: 'Latest' }));

      expect(onFollowChange).toHaveBeenCalledWith(true);
    });
  });

  describe('Copy and Download', () => {
    it('copy the visible lines', async () => {
      const { user } = renderViewer();

      await user.selectOptions(screen.getByRole('combobox', { name: 'Level' }), 'error');
      await user.click(screen.getByRole('button', { name: 'Copy log' }));

      expect(await navigator.clipboard.readText()).toBe('Error: boom');
    });

    it('download the visible lines as a file', async () => {
      const urls: Blob[] = [];
      vi.stubGlobal('URL', {
        createObjectURL: (blob: Blob) => {
          urls.push(blob);
          return 'blob:log';
        },
        revokeObjectURL: () => undefined,
      });
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
      const { user } = renderViewer();

      await user.selectOptions(screen.getByRole('combobox', { name: 'Level' }), 'warning');
      await user.click(screen.getByRole('button', { name: 'Download log' }));

      expect(click).toHaveBeenCalledOnce();
      expect(await urls[0]?.text()).toBe('warning: slow disk');
    });
  });
});
