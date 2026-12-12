import { act } from '@testing-library/react';

import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { postAction } from '@/lib/post-action';
import { STEP_MESSAGE, TRIAGE_URL } from '@/sw/notification-click';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');
vi.mock(import('@/lib/post-action'), async (original) => ({
  ...(await original()),
  postAction: vi.fn(() => new Promise<never>(() => undefined)),
}));

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

const RUNS = [
  makeRun({
    id: 'r1',
    name: 'task-r1',
    status: 'failed',
    finishedAt: new Date().toISOString(),
    allowedActions: ['retry', 'discard', 'resolve'],
  }),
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

const stubWorker = () => {
  const worker = new EventTarget();
  Object.defineProperty(navigator, 'serviceWorker', { value: worker, configurable: true });
  onTestFinished(() => {
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });
  return (data: unknown) => {
    act(() => {
      worker.dispatchEvent(new MessageEvent('message', { data }));
    });
  };
};

// happy-dom has no scrollTo, which the drawer's log calls to follow its end.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { value: vi.fn(), configurable: true });
});

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  window.history.replaceState(null, '', '/');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

describe('notification actions', () => {
  describe('User Interactions', () => {
    it('takes the step a notification action sent, through the write guard', async () => {
      addToken();
      const post = stubWorker();
      render(<App />);
      await screen.findByRole('tablist');

      post({ type: STEP_MESSAGE, step: 'retry', runId: 'r1' });

      expect(postAction).toHaveBeenCalledWith({
        request: { action: 'retry', id: 'r1', body: {} },
        token: TOKEN,
      });
    });

    it('opens triage mode from the grouped notification', async () => {
      stubWorker();
      window.history.replaceState(null, '', TRIAGE_URL);
      render(<App />);

      expect(await screen.findByRole('dialog', { name: /triage/i })).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('opens the run where the page cannot write, as in LAN mode', async () => {
      const post = stubWorker();
      render(<App />);
      await screen.findByRole('tablist');

      post({ type: STEP_MESSAGE, step: 'retry', runId: 'r1' });

      expect(window.location.pathname).toBe('/runs/r1');
      expect(postAction).not.toHaveBeenCalled();
    });
  });
});
