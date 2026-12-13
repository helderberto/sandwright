import { App } from '@/app';
import { useRail } from '@/hooks/use-rail';
import { useRuns } from '@/hooks/use-runs';
import { NO_MACHINE } from '@/lib/api';
import type { MachinePayload } from '@/lib/machine-types';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');
vi.mock('@/hooks/use-rail');

const MACHINE: MachinePayload = {
  ...NO_MACHINE,
  projects: [
    { id: 'calm', repo: '/me/calm', state: 'watching', dailyBudgetMs: null, parallel: null },
    { id: 'stuck', repo: '/me/stuck', state: 'watching', dailyBudgetMs: null, parallel: null },
  ],
};

const showRail = (machine: MachinePayload) => {
  vi.mocked(useRail).mockReturnValue({
    machine,
    readyIssues: {},
    collapsed: false,
    toggle: vi.fn(),
    pins: [],
    togglePin: vi.fn(),
  });
};

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.mocked(useRuns).mockReturnValue({
    runs: [makeRun({ id: 'f1', repo: '/me/stuck', status: 'failed', error: 'boom' })],
    connection: 'live',
    receivedAt: null,
  });
  showRail(MACHINE);
  window.history.replaceState(null, '', '/projects');
});

describe('projects page', () => {
  it('opens at /projects with every project, the stuck one first', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Projects' })).toBeInTheDocument();
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
    expect(rows.map((row) => within(row).getAllByRole('link')[0]?.textContent)).toStrictEqual([
      'stuck',
      'calm',
    ]);
  });

  it('shows the skeleton until the machine arrives', async () => {
    showRail(NO_MACHINE);
    render(<App />);

    expect(await screen.findByRole('status', { name: 'Loading projects' })).toBeInTheDocument();
  });

  it('opens a project runs from its row', async () => {
    const { user } = render(<App />);

    await user.click(await screen.findByRole('link', { name: 'calm' }));

    expect(window.location.search).toBe('?project=%2Fme%2Fcalm');
  });

  it('opens from the runs page with G P', async () => {
    window.history.replaceState(null, '', '/');
    const { user } = render(<App />);
    await screen.findByRole('tab', { name: /Needs attention/ });

    await user.keyboard('gp');

    expect(await screen.findByRole('heading', { level: 1, name: 'Projects' })).toBeInTheDocument();
  });
});
