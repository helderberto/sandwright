import type { MachineProject } from '@/lib/machine-types';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/render';

import { ProjectSidebar, WIDE_QUERY } from './project-sidebar';

const NOW = Date.parse('2026-01-10T12:00:00.000Z');

const RUNS: readonly RunRecord[] = [
  makeRun({ id: 'a1', repo: '/me/app', name: 'login.md' }),
  makeRun({ id: 'b1', repo: '/me/api', name: 'footer.md' }),
];

const APP: MachineProject = {
  id: '0123456789ab',
  repo: '/me/app',
  state: 'paused',
  dailyBudgetMs: null,
  parallel: null,
};

const renderSidebar = ({
  projects,
  collapsed = false,
}: {
  projects: readonly MachineProject[];
  collapsed?: boolean;
}) =>
  render(
    <ProjectSidebar
      runs={RUNS}
      rail={{
        machine: {
          maxAgents: null,
          defaults: {},
          watches: [],
          usage: null,
          queues: [],
          projects,
          batchQueues: [],
        },
        readyIssues: {},
        collapsed,
        toggle: vi.fn(),
        pins: [],
        togglePin: vi.fn(),
      }}
      writers={{ onAct: null, onResolve: null }}
      value={null}
      now={NOW}
      timeZone="UTC"
      onView={vi.fn()}
    />,
  );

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

describe('ProjectSidebar, watched projects', () => {
  it("shows each watched project's state on the rail", () => {
    renderSidebar({ projects: [APP] });

    const list = screen.getByRole('list', { name: 'Watched projects' });
    expect(within(list).getByText('paused')).toBeInTheDocument();
  });

  it('shows no watch section without watched projects, or collapsed', () => {
    renderSidebar({ projects: [] });
    expect(screen.queryByRole('list', { name: 'Watched projects' })).toBeNull();
  });

  it('hides the watch section when collapsed', () => {
    renderSidebar({ projects: [APP], collapsed: true });
    expect(screen.queryByRole('list', { name: 'Watched projects' })).toBeNull();
  });
});
