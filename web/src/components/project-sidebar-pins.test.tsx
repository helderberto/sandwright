import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { PINS_KEY } from '@/lib/pins';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/render';

import { ProjectSidebar, WIDE_QUERY } from './project-sidebar';

vi.mock('@/hooks/use-runs');

const NOW = Date.parse('2026-01-10T12:00:00.000Z');
const CORPORE = '/Users/me/code/corpore';
const WEB = '/Users/me/code/web';
const DONE = {
  queuedAt: '2026-01-10T11:55:00.000Z',
  startedAt: '2026-01-10T11:55:00.000Z',
  finishedAt: '2026-01-10T11:55:00.000Z',
};

const RUNS: readonly RunRecord[] = [
  makeRun({ id: 'c1', repo: CORPORE, name: 'billing.md', status: 'failed', error: 'x', ...DONE }),
  makeRun({ id: 'w1', repo: WEB, name: 'footer.md', ...DONE }),
];

const nav = () => screen.getByRole('navigation', { name: 'Projects' });

const headings = () =>
  within(nav())
    .getAllByRole('heading')
    .map((heading) => heading.textContent);

const renderSidebar = (pins: readonly string[]) => {
  const togglePin = vi.fn();
  return {
    togglePin,
    ...render(
      <ProjectSidebar
        runs={RUNS}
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
          collapsed: false,
          toggle: vi.fn(),
          pins,
          togglePin,
        }}
        writers={{ onAct: null, onResolve: null }}
        value={null}
        now={NOW}
        timeZone="UTC"
        onView={vi.fn()}
      />,
    ),
  };
};

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === WIDE_QUERY,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
});

describe('Pinned projects in the rail', () => {
  describe('Rendering', () => {
    it('lists pinned projects first, out of their groups', () => {
      renderSidebar([WEB]);

      expect(headings()).toEqual(['Pinned', 'Needs you']);
      expect(within(nav()).getByRole('button', { name: 'Pin web' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
  });

  describe('User Interactions', () => {
    it('pins a project from its button', async () => {
      const { user, togglePin } = renderSidebar([]);

      await user.click(within(nav()).getByRole('button', { name: 'Pin corpore' }));

      expect(togglePin).toHaveBeenCalledWith(CORPORE);
    });
  });
});

describe('Pinned projects in the dashboard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    window.history.replaceState(null, '', '/');
    window.localStorage.removeItem(PINS_KEY);
    vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
  });

  const project = () => new URLSearchParams(window.location.search).get('project');

  it('keeps a pin across a reload', async () => {
    const { user, unmount } = render(<App />);
    await user.click(within(nav()).getByRole('button', { name: 'Pin web' }));
    unmount();

    render(<App />);

    expect(headings()).toEqual(['Pinned', 'Needs you']);
  });

  it('steps through projects in the rail order with ] and [, and 0 selects all', async () => {
    window.localStorage.setItem(PINS_KEY, JSON.stringify([WEB]));
    const { user } = render(<App />);

    await user.keyboard(']');
    expect(project()).toBe(WEB);

    await user.keyboard(']');
    expect(project()).toBe(CORPORE);

    await user.keyboard('[[');
    expect(project()).toBe(WEB);

    await user.keyboard('0');
    expect(project()).toBeNull();
  });
});
