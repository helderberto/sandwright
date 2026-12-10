// @vitest-environment jsdom
import { render, screen, within } from '@/test-support/testing-library';
import type { MachineProject } from '@/lib/machine-types';

import { WatchedProjects } from './watched-projects';

const app: MachineProject = {
  id: '0123456789ab',
  repo: '/me/app',
  state: 'watching',
  dailyBudgetMs: null,
  parallel: null,
};

const api: MachineProject = { ...app, id: 'ba9876543210', repo: '/me/api', state: 'budget spent' };

describe('WatchedProjects', () => {
  describe('Rendering', () => {
    it("lists each watched project with its watch's state", () => {
      render(<WatchedProjects projects={[app, api]} token="tok" />);

      const [first, second] = screen.getAllByRole('listitem');
      expect(within(first as HTMLElement).getByText('app')).toBeInTheDocument();
      expect(within(first as HTMLElement).getByText('watching')).toBeInTheDocument();
      expect(within(second as HTMLElement).getByText('budget spent for today')).toBeInTheDocument();
    });

    it('names the factory-health issue behind a paused project', () => {
      render(
        <WatchedProjects projects={[{ ...app, state: 'paused', healthIssue: 77 }]} token={null} />,
      );

      expect(screen.getByText('paused, issue #77')).toBeInTheDocument();
    });

    it('offers no buttons without the write token', () => {
      render(<WatchedProjects projects={[app]} token={null} />);

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('pauses a project, then offers to resume it', async () => {
      const fetch = vi.fn(() => Promise.resolve(new Response('{"ok":true}')));
      vi.stubGlobal('fetch', fetch);
      const { user } = render(<WatchedProjects projects={[app]} token="tok" />);

      await user.click(screen.getByRole('button', { name: 'Pause app' }));

      expect(fetch).toHaveBeenCalledWith('/api/projects/0123456789ab/pause', expect.anything());
      expect(await screen.findByText('paused')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Resume app' })).toBeInTheDocument();
    });

    it('keeps the state when the dashboard refuses', async () => {
      vi.stubGlobal('fetch', () => Promise.resolve(new Response('{}', { status: 403 })));
      const { user } = render(<WatchedProjects projects={[app]} token="tok" />);

      await user.click(screen.getByRole('button', { name: 'Pause app' }));

      expect(await screen.findByRole('button', { name: 'Pause app' })).toBeInTheDocument();
      expect(screen.getByText('watching')).toBeInTheDocument();
    });
  });
});
