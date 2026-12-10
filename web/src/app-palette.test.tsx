import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

const RUNS = [
  makeRun({
    id: 'r1',
    name: 'task-r1',
    status: 'failed',
    error: 'Setup broke',
    finishedAt: new Date().toISOString(),
    allowedActions: ['retry', 'resolve'],
  }),
  makeRun({ id: 'r2', name: 'task-r2', status: 'done', allowedActions: [] }),
];

const addToken = () => {
  const meta = document.createElement('meta');
  meta.name = 'sandwright-csrf';
  meta.content = TOKEN;
  document.head.append(meta);
  onTestFinished(() => {
    meta.remove();
  });
};

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json({ ok: true, message: 'Retried r1.' }))),
  );
  window.history.replaceState(null, '', '/');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

const box = () => screen.findByRole('combobox', { name: 'Search runs, projects and actions' });

describe('the command palette', () => {
  it('opens on Ctrl K, runs an action on the selected run and closes', async () => {
    addToken();
    const { user } = render(<App />);
    await screen.findByRole('button', { name: 'task-r1' });
    await user.keyboard('j{Control>}k{/Control}');
    await user.type(await box(), 'retry{Enter}');

    expect(fetch).toHaveBeenCalledWith('/api/runs/r1/retry', expect.anything());
    expect(screen.queryByRole('dialog', { name: 'Command palette' })).toBeNull();
  });

  it('opens from the top bar hint', async () => {
    const { user } = render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Open the command palette' }));
    expect(await box()).toHaveFocus();
  });

  it('shows the actions disabled with the reason in a read-only session', async () => {
    const { user } = render(<App />);
    await user.keyboard('{Control>}k{/Control}');
    await user.type(await box(), 'retry');
    const option = screen.getByRole('option', { name: /Retry the selected run/ });
    expect(option).toHaveAttribute('aria-disabled', 'true');
    expect(option).toHaveTextContent('Read-only here');
  });

  it('goes to Needs attention with G A', async () => {
    const { user } = render(<App />);
    await screen.findByRole('tab', { name: /Needs attention/ });
    await user.keyboard('ga');
    expect(window.location.search).toBe('?tab=attention');
  });
});
