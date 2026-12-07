import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const RUNS = [
  makeRun({
    id: 'r1',
    name: 'theme.md',
    status: 'incomplete',
    handoff: { note: '## Next\n\nThe dark palette.', failedCheck: null },
  }),
];

// happy-dom has no scrollTo, which the drawer's log calls to follow its end.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { value: vi.fn(), configurable: true });
});

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  // The log and work stay loading: this test is about the note.
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise<Response>(() => undefined)),
  );
  window.history.replaceState(null, '', '/?run=r1');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

describe('the drawer', () => {
  describe('Rendering', () => {
    it("shows the run's latest handoff note", async () => {
      render(<App />);

      const drawer = within(await screen.findByRole('dialog'));
      expect(drawer.getByRole('region', { name: 'Handoff note' })).toHaveTextContent(
        'The dark palette.',
      );
    });
  });
});
