import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { CSRF_META } from '@/lib/run-actions';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const EARLIER = makeRun({
  id: 'r1',
  name: 'theme.md',
  status: 'incomplete',
  queuedAt: '2026-01-10T09:00:00.000Z',
  note: { text: 'Use the v2 API', addedAt: '2026-01-10T09:30:00.000Z' },
  allowedActions: ['continue', 'retry', 'discard'],
});

const LATEST = makeRun({
  id: 'r2',
  name: 'theme.md',
  status: 'failed',
  allowedActions: ['continue', 'retry', 'discard'],
  triage: {
    attention: true,
    needsYou: null,
    earlier: [{ id: 'r1', status: 'incomplete', queuedAt: '2026-01-10T09:00:00.000Z' }],
    supersededBy: null,
  },
});

const DONE = makeRun({ id: 'r3', name: 'other.md', status: 'done' });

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
  const meta = document.createElement('meta');
  meta.name = CSRF_META;
  meta.content = 'token';
  document.head.append(meta);
  onTestFinished(() => {
    meta.remove();
  });
  vi.mocked(useRuns).mockReturnValue({
    runs: [LATEST, EARLIER, DONE],
    connection: 'live',
    receivedAt: null,
  });
});

const openDrawer = async (id: string) => {
  window.history.replaceState(null, '', `/?run=${id}`);
  render(<App />);
  return within(await screen.findByRole('dialog'));
};

describe('the drawer', () => {
  describe('Rendering', () => {
    it('offers a note for the next pass, listing the notes sent to earlier tries', async () => {
      const drawer = await openDrawer('r2');

      expect(drawer.getByRole('region', { name: 'For the next pass' })).toBeInTheDocument();
      expect(drawer.getByRole('list', { name: 'Notes sent' })).toHaveTextContent('Use the v2 API');
    });

    it('offers no note for a run that cannot be continued', async () => {
      const drawer = await openDrawer('r3');

      expect(drawer.queryByRole('region', { name: 'For the next pass' })).toBeNull();
    });
  });
});
