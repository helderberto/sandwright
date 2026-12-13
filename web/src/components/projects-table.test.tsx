// @vitest-environment jsdom
import { render, screen, within } from '@/test-support/testing-library';
import type { ProjectRow } from '@/lib/project-rows';
import { setProjectWatch } from '@/lib/project-watch';

import { ProjectsTable } from './projects-table';

vi.mock('@/lib/project-watch', () => ({ setProjectWatch: vi.fn() }));

const HOUR = 3_600_000;
const NOW = Date.parse('2026-12-07T12:00:00.000Z');

const row = (overrides: Partial<ProjectRow> = {}): ProjectRow => ({
  id: '0123456789ab',
  repo: '/me/app',
  name: 'app',
  state: 'watching',
  lastPoll: '2026-12-07T11:55:00.000Z',
  strip: [
    { runId: 'r1', outcome: 'done' },
    { runId: 'r2', outcome: 'attention' },
  ],
  budget: { usedMs: HOUR, capMs: 4 * HOUR },
  openPrs: 2,
  attention: 1,
  lastFailure: {
    runId: 'run-9',
    title: 'Fix login',
    reason: 'pnpm test failed',
    at: '2026-12-07T10:00:00.000Z',
  },
  ...overrides,
});

const renderTable = (rows: readonly ProjectRow[], token: string | null = 'tok') =>
  render(<ProjectsTable rows={rows} now={NOW} token={token} />);

describe('ProjectsTable', () => {
  describe('Rendering', () => {
    it('shows each column of a project', () => {
      renderTable([row()]);

      const cells = within(screen.getAllByRole('row')[1] as HTMLElement);
      expect(cells.getByText('watching')).toBeInTheDocument();
      expect(cells.getByText('polled 5m ago')).toBeInTheDocument();
      expect(
        cells.getByRole('img', { name: 'Last 2 runs: done, needs attention' }),
      ).toBeInTheDocument();
      expect(cells.getByText('1h 00m of 4h 00m')).toBeInTheDocument();
      expect(cells.getByText('2')).toBeInTheDocument();
      expect(cells.getByText('pnpm test failed')).toBeInTheDocument();
    });

    it("links the project to its runs and the last failure to the run's page", () => {
      renderTable([row()]);

      expect(screen.getByRole('link', { name: 'app' })).toHaveAttribute(
        'href',
        '/?project=%2Fme%2Fapp',
      );
      expect(screen.getByRole('link', { name: 'Fix login' })).toHaveAttribute(
        'href',
        '/runs/run-9',
      );
    });

    it('calls a project without a watch stopped, and says what it lacks', () => {
      renderTable([
        row({ state: 'not watching', lastPoll: null, budget: null, lastFailure: null, strip: [] }),
      ]);

      const cells = within(screen.getAllByRole('row')[1] as HTMLElement);
      expect(cells.getByText('stopped')).toBeInTheDocument();
      expect(cells.getByText('never polled')).toBeInTheDocument();
      expect(cells.getByText('no runs yet')).toBeInTheDocument();
      expect(cells.getByText('no cap')).toBeInTheDocument();
      expect(cells.getByText('none')).toBeInTheDocument();
    });

    it('disables the actions in a read-only session', () => {
      renderTable([row()], null);

      expect(screen.getByRole('button', { name: 'Pause app' })).toBeDisabled();
    });

    it('says so when no project is configured', () => {
      renderTable([]);

      expect(screen.getByText('No projects configured')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('resumes a paused project', async () => {
      vi.mocked(setProjectWatch).mockResolvedValueOnce(true);
      const { user } = renderTable([row({ state: 'paused' })]);

      await user.click(screen.getByRole('button', { name: 'Resume app' }));

      expect(setProjectWatch).toHaveBeenCalledWith({
        id: '0123456789ab',
        action: 'resume',
        token: 'tok',
      });
      expect(await screen.findByRole('button', { name: 'Pause app' })).toBeInTheDocument();
    });

    it('follows the machine once its next check brings a new state', async () => {
      vi.mocked(setProjectWatch).mockResolvedValueOnce(true);
      const { user, rerender } = renderTable([row({ state: 'watching' })]);

      await user.click(screen.getByRole('button', { name: 'Pause app' }));
      expect(await screen.findByRole('button', { name: 'Resume app' })).toBeInTheDocument();

      rerender(
        <ProjectsTable
          rows={[row({ state: 'watching', lastPoll: '2026-12-07T11:59:00.000Z' })]}
          now={NOW}
          token="tok"
        />,
      );

      expect(screen.getByRole('button', { name: 'Pause app' })).toBeInTheDocument();
    });
  });
});
