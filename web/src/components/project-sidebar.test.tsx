import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { projectsFrom } from '@/lib/projects';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/render';

import { ProjectSidebar, WIDE_QUERY } from './project-sidebar';

vi.mock('@/hooks/use-runs');

const NOW = Date.parse('2026-01-10T12:00:00.000Z');
const CORPORE = '/Users/me/code/corpore';
const WEB = '/Users/me/code/web';
const DONE = {
  queuedAt: '2026-01-10T11:00:00.000Z',
  startedAt: '2026-01-10T11:00:00.000Z',
  finishedAt: '2026-01-10T11:55:00.000Z',
};

const RUNS: readonly RunRecord[] = [
  makeRun({ id: 'c1', batchId: 'b1', repo: CORPORE, name: 'login.md', status: 'running' }),
  makeRun({ id: 'c2', batchId: 'b1', repo: CORPORE, name: 'search.md', ...DONE }),
  makeRun({ id: 'c3', batchId: 'b1', repo: CORPORE, name: 'billing.md', status: 'failed' }),
  makeRun({ id: 'c4', batchId: 'b1', repo: CORPORE, name: 'export.md', status: 'queued' }),
  makeRun({ id: 'w1', batchId: 'b2', repo: WEB, name: 'footer.md', ...DONE }),
].map((run) => ({ ...run, finishedAt: run.status === 'done' ? run.finishedAt : null }));

const showWidth = (wide: boolean) => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: wide && query === WIDE_QUERY,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
};

const renderSidebar = (runs: readonly RunRecord[], value: string | null = null) => {
  const onChange = vi.fn();
  return {
    onChange,
    ...render(
      <ProjectSidebar
        projects={projectsFrom(runs, NOW)}
        value={value}
        now={NOW}
        onChange={onChange}
      />,
    ),
  };
};

const nav = () => screen.getByRole('navigation', { name: 'Projects' });

const project = (name: string) => within(nav()).getByRole('link', { name: new RegExp(name) });

beforeEach(() => {
  showWidth(true);
});

describe('ProjectSidebar', () => {
  describe('Rendering', () => {
    it('lists All projects first, then each project', () => {
      renderSidebar(RUNS);
      expect(
        within(nav())
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toEqual([
        'All projects',
        expect.stringContaining('corpore'),
        expect.stringContaining('web'),
      ]);
    });

    it('shows counts, batch progress and last activity', () => {
      renderSidebar(RUNS);
      const corpore = within(project('corpore'));
      expect(corpore.getByText('1 running')).toBeInTheDocument();
      expect(corpore.getByText('1 queued')).toBeInTheDocument();
      expect(corpore.getByText('1 needs attention')).toBeInTheDocument();
      expect(corpore.getByText('2 of 4 in batch')).toBeInTheDocument();
      expect(corpore.getByText('just now')).toBeInTheDocument();
      expect(within(project('web')).getByText('5m ago')).toBeInTheDocument();
    });

    it('marks a project with a live dot while anything runs', () => {
      renderSidebar(RUNS);
      expect(within(project('corpore')).getByRole('img', { name: 'Live' })).toBeInTheDocument();
      expect(within(project('web')).queryByRole('img', { name: 'Live' })).not.toBeInTheDocument();
    });

    it('marks the chosen project as current', () => {
      renderSidebar(RUNS, WEB);
      expect(project('web')).toHaveAttribute('aria-current', 'page');
      expect(project('All projects')).not.toHaveAttribute('aria-current');
    });

    it('marks All projects as current with none chosen', () => {
      renderSidebar(RUNS);
      expect(project('All projects')).toHaveAttribute('aria-current', 'page');
    });

    it('renders a compact switcher at narrow widths', () => {
      showWidth(false);
      renderSidebar(RUNS);
      expect(project('corpore')).toBeInTheDocument();
      expect(within(project('corpore')).getByRole('img', { name: 'Live' })).toBeInTheDocument();
      expect(screen.queryByText('2 of 4 in batch')).not.toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('reports the chosen project', async () => {
      const { user, onChange } = renderSidebar(RUNS);
      await user.click(project('web'));
      expect(onChange).toHaveBeenCalledWith(WEB);
    });

    it('reports All projects as no project', async () => {
      const { user, onChange } = renderSidebar(RUNS, WEB);
      await user.click(project('All projects'));
      expect(onChange).toHaveBeenCalledWith(null);
    });
  });

  describe('Edge Cases', () => {
    it('is hidden with a single repo', () => {
      renderSidebar(RUNS.filter((run) => run.repo === CORPORE));
      expect(screen.queryByRole('navigation', { name: 'Projects' })).not.toBeInTheDocument();
    });
  });
});

describe('ProjectSidebar in the dashboard', () => {
  const summary = () => within(screen.getByRole('region', { name: 'Summary' }));

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    window.history.replaceState(null, '', '/');
    vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live' });
  });

  it('filters the list and summary through the project filter', async () => {
    const { user } = render(<App />);
    await user.click(project('web'));

    expect(screen.getByText('footer.md')).toBeInTheDocument();
    expect(screen.queryByText('login.md')).not.toBeInTheDocument();
    expect(summary().queryByText('1 failed')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Project' })).toHaveValue(WEB);
    expect(new URLSearchParams(window.location.search).get('project')).toBe(WEB);
    expect(project('web')).toHaveAttribute('aria-current', 'page');
  });

  it('follows a choice made in the toolbar filter', async () => {
    const { user } = render(<App />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'corpore');
    expect(project('corpore')).toHaveAttribute('aria-current', 'page');
  });
});
