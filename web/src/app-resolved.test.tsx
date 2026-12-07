import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const RUNS = [
  makeRun({ id: 'a', name: 'billing.md', status: 'failed' }),
  makeRun({
    id: 'b',
    name: 'search.md',
    status: 'failed',
    resolvedAt: '2026-01-10T11:00:00.000Z',
    resolvedReason: 'fixed in 0.10.1',
  }),
  makeRun({ id: 'c', name: 'export.md', status: 'done' }),
];

const tab = (name: string) => screen.getByRole('tab', { name: new RegExp(name) });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-01-10T20:00:00.000Z') });
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  window.history.replaceState(null, '', '/');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

describe('resolved runs', () => {
  describe('Rendering', () => {
    it('leave Needs attention and its counts', () => {
      window.history.replaceState(null, '', '/?window=all');
      render(<App />);

      expect(tab('Attention')).toHaveTextContent('1');
      expect(
        within(screen.getByRole('region', { name: 'Summary' })).getByText('1 failed'),
      ).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('show under Finished with a Resolved badge and the reason', async () => {
      const { user } = render(<App />);
      await user.click(tab('Finished'));

      expect(screen.getByText('search.md')).toBeInTheDocument();
      expect(screen.getAllByText('Resolved').length).toBeGreaterThan(0);
      expect(screen.getByText('Resolved: fixed in 0.10.1')).toBeInTheDocument();
    });

    it('are not listed under Needs attention', async () => {
      const { user } = render(<App />);
      await user.click(tab('Attention'));

      expect(screen.getByText('billing.md')).toBeInTheDocument();
      expect(screen.queryByText('search.md')).not.toBeInTheDocument();
    });
  });
});
