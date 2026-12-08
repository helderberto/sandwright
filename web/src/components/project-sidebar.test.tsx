import { App } from '@/app';
import { RAIL_KEY } from '@/hooks/use-rail-collapsed';
import { useRuns } from '@/hooks/use-runs';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/render';

import { ProjectSidebar, WIDE_QUERY } from './project-sidebar';

vi.mock('@/hooks/use-runs');

const NOW = Date.parse('2026-01-10T12:00:00.000Z');
const CORPORE = '/Users/me/code/corpore';
const WEB = '/Users/me/code/web';
const OLD = '/Users/me/code/old';
const at = (iso: string) => ({ queuedAt: iso, startedAt: iso, finishedAt: iso });
const DONE = at('2026-01-10T11:55:00.000Z');

const RUNS: readonly RunRecord[] = [
  makeRun({ id: 'c1', repo: CORPORE, name: 'login.md', status: 'running', finishedAt: null }),
  makeRun({ id: 'c2', repo: CORPORE, name: 'billing.md', status: 'failed', error: 'x', ...DONE }),
  makeRun({ id: 'w1', repo: WEB, name: 'footer.md', ...DONE }),
  makeRun({ id: 'o1', repo: OLD, name: 'legacy.md', ...at('2026-01-01T10:00:00.000Z') }),
];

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

const renderSidebar = ({
  runs = RUNS,
  value = null,
  collapsed = false,
}: { runs?: readonly RunRecord[]; value?: string | null; collapsed?: boolean } = {}) => {
  const onView = vi.fn();
  const toggle = vi.fn();
  return {
    onView,
    toggle,
    ...render(
      <ProjectSidebar
        runs={runs}
        rail={{
          machine: {
            maxAgents: 4,
            defaults: {},
            watches: [],
            usage: null,
            queues: [],
            projects: [],
            batchQueues: [],
          },
          readyIssues: {},
          collapsed,
          toggle,
          pins: [],
          togglePin: vi.fn(),
        }}
        writers={{ onAct: null, onResolve: null }}
        value={value}
        now={NOW}
        timeZone="UTC"
        onView={onView}
      />,
    ),
  };
};

const nav = () => screen.getByRole('navigation', { name: 'Projects' });

const project = (name: string) => within(nav()).getByRole('link', { name: new RegExp(`^${name}`) });

beforeEach(() => {
  showWidth(true);
});

describe('ProjectSidebar', () => {
  describe('Rendering', () => {
    it('ends with how to add a project', () => {
      renderSidebar();
      expect(within(nav()).getByText('Add a project')).toBeInTheDocument();
    });

    it('drops Add a project when collapsed', () => {
      renderSidebar({ collapsed: true });
      expect(within(nav()).queryByText('Add a project')).toBeNull();
    });

    it('shows the machine strip', () => {
      renderSidebar();
      expect(within(nav()).getByText(/^1 of 4 agents active · \d+ queued$/)).toBeInTheDocument();
    });

    it('lists All projects first with its totals, then the groups in order', () => {
      renderSidebar();
      expect(project('All projects')).toHaveTextContent('1 running · 1 needs you');
      expect(
        within(nav())
          .getAllByRole('heading')
          .map((heading) => heading.textContent),
      ).toEqual(['Needs you', 'Idle']);
    });

    it('keeps Quiet projects collapsed behind their count', () => {
      renderSidebar();
      expect(within(nav()).getByRole('button', { name: 'Quiet (1)' })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
      expect(within(nav()).queryByRole('link', { name: /^old/ })).not.toBeInTheDocument();
    });

    it('marks the chosen project as current', () => {
      renderSidebar({ value: WEB });
      expect(project('web')).toHaveAttribute('aria-current', 'page');
      expect(project('All projects')).not.toHaveAttribute('aria-current');
    });

    it('marks All projects as current with none chosen', () => {
      renderSidebar();
      expect(project('All projects')).toHaveAttribute('aria-current', 'page');
    });

    it('shows badges with their counts when collapsed', () => {
      renderSidebar({ collapsed: true });
      expect(project('corpore')).toHaveAccessibleName('corpore, Needs you, 1');
      expect(within(nav()).getByRole('button', { name: 'Expand projects' })).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('reports the chosen project', async () => {
      const { user, onView } = renderSidebar();
      await user.click(project('web'));
      expect(onView).toHaveBeenCalledWith({ project: WEB });
    });

    it('reports All projects as no project', async () => {
      const { user, onView } = renderSidebar({ value: WEB });
      await user.click(project('All projects'));
      expect(onView).toHaveBeenCalledWith({ project: null });
    });

    it('opens the Quiet group', async () => {
      const { user } = renderSidebar();
      await user.click(within(nav()).getByRole('button', { name: 'Quiet (1)' }));
      expect(project('old')).toBeInTheDocument();
    });

    it('collapses from its button', async () => {
      const { user, toggle } = renderSidebar();
      await user.click(within(nav()).getByRole('button', { name: 'Collapse projects' }));
      expect(toggle).toHaveBeenCalledTimes(1);
    });
  });

  describe('Edge Cases', () => {
    it('is hidden with a single repo', () => {
      renderSidebar({ runs: RUNS.filter((run) => run.repo === CORPORE) });
      expect(screen.queryByRole('navigation', { name: 'Projects' })).not.toBeInTheDocument();
    });

    it('shows the Quiet group open when the chosen project is quiet', () => {
      renderSidebar({ value: OLD });
      expect(project('old')).toHaveAttribute('aria-current', 'page');
    });
  });
});

describe('ProjectSidebar in the dashboard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    window.history.replaceState(null, '', '/');
    window.localStorage.removeItem(RAIL_KEY);
    vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
  });

  it('filters the list through the project filter', async () => {
    const { user } = render(<App />);
    await user.click(project('web'));

    expect(screen.getByText('footer.md')).toBeInTheDocument();
    expect(screen.queryByText('login.md')).not.toBeInTheDocument();
    expect(new URLSearchParams(window.location.search).get('project')).toBe(WEB);
  });

  it('opens a project on Needs attention from its Needs you pill', async () => {
    const { user } = render(<App />);
    await user.click(within(nav()).getByRole('link', { name: /^Needs you: open corpore/ }));

    const params = new URLSearchParams(window.location.search);
    expect(params.get('project')).toBe(CORPORE);
    expect(params.get('tab')).toBe('attention');
  });

  it('keeps the rail collapsed across a reload, and b toggles it', async () => {
    const { user, unmount } = render(<App />);
    await user.click(within(nav()).getByRole('button', { name: 'Collapse projects' }));
    unmount();

    const reloaded = render(<App />);
    expect(within(nav()).getByRole('button', { name: 'Expand projects' })).toBeInTheDocument();
    await reloaded.user.keyboard('b');
    expect(within(nav()).getByRole('button', { name: 'Collapse projects' })).toBeInTheDocument();
  });

  it("replaces the toolbar's Project menu on wide screens", () => {
    render(<App />);
    expect(nav()).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Project' })).not.toBeInTheDocument();
  });

  it('gives way to the Project menu on narrow screens', async () => {
    showWidth(false);
    const { user } = render(<App />);
    expect(screen.queryByRole('navigation', { name: 'Projects' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'corpore');
    expect(screen.queryByText('footer.md')).not.toBeInTheDocument();
  });
});
