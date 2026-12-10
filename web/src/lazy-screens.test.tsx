// Not the test-support wrappers: they load every screen up front.
import { configure, render, screen } from '@testing-library/react';

import { App } from '@/app';
import { RunSheet } from '@/components/run-sheet';
import { TabBody } from '@/components/tab-body';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '#/test-support';

vi.mock('@/hooks/use-runs');

const RUN = makeRun({ id: 'r1', name: 'theme.md' });

// Vite transforms each lazy chunk on first import. Under load that outlasts findBy's 1s,
// so load them once here, in a hook with a longer limit. The skeleton still shows first.
// The first render of a whole screen is cold too: about 1s alone, so findBy gets a ceiling
// for a loaded machine. Each wait still ends as soon as the screen shows.
configure({ asyncUtilTimeout: 10_000 });
beforeAll(async () => {
  await Promise.all([
    import('@/components/header'),
    import('@/runs-page'),
    import('@/phone-page'),
    import('@/components/settings-view'),
    import('@/components/pair-device'),
    import('@/components/run-page'),
    import('@/components/reviews-panel'),
    import('@/components/run-body'),
  ]);
}, 30_000);

// happy-dom has no scrollTo, which the drawer's log calls to follow its end.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { value: vi.fn(), configurable: true });
});

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  vi.mocked(useRuns).mockReturnValue({ runs: [RUN], connection: 'live', receivedAt: null });
  window.history.replaceState(null, '', '/');
});

describe('screens loaded on demand', () => {
  describe('Rendering', () => {
    it('shows the runs and the header after the skeleton', async () => {
      render(<App />);

      expect(screen.getByRole('status', { name: 'Loading runs' })).toBeInTheDocument();
      expect(await screen.findByRole('tab', { name: /Needs attention/ })).toBeInTheDocument();
      expect(await screen.findByRole('link', { name: 'Settings' })).toBeInTheDocument();
    });

    it('shows Settings after its skeleton', async () => {
      window.history.replaceState(null, '', '/settings');

      render(<App />);

      expect(screen.getByRole('status', { name: 'Loading settings' })).toBeInTheDocument();
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Settings' }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('status', { name: 'Loading settings' })).not.toBeInTheDocument();
    });

    it('shows pairing after its skeleton', async () => {
      vi.mocked(useRuns).mockReturnValue({
        runs: null,
        connection: 'unauthorized',
        receivedAt: null,
      });

      render(<App />);

      expect(screen.getByRole('status', { name: 'Loading pairing' })).toBeInTheDocument();
      expect(await screen.findByRole('heading', { name: 'Pair this device' })).toBeInTheDocument();
    });

    it('shows the Reviews tab after its skeleton', async () => {
      render(
        <TabBody
          tab="reviews"
          runs={[RUN]}
          now={Date.now()}
          onOpen={vi.fn()}
          onResolve={null}
          onBulk={null}
          onTriage={vi.fn()}
          onAct={null}
        >
          {null}
        </TabBody>,
      );

      expect(screen.getByRole('status', { name: 'Loading reviews' })).toBeInTheDocument();
      expect(await screen.findByRole('region', { name: 'Reviews' })).toBeInTheDocument();
    });

    it('shows the run drawer body after its skeleton', async () => {
      render(
        <RunSheet
          run={RUN}
          open
          now={Date.now()}
          follow
          onFollowChange={vi.fn()}
          onClose={vi.fn()}
          onOpen={vi.fn()}
        />,
      );

      expect(screen.getByRole('status', { name: 'Loading the run' })).toBeInTheDocument();
      expect(await screen.findByRole('region', { name: 'Log' })).toBeInTheDocument();
    });
  });
});
