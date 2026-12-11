import { act } from '@testing-library/react';

import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { STEP_MESSAGE, TRIAGE_URL } from '@/sw/notification-click';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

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
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise<Response>(() => undefined)),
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

      expect(fetch).toHaveBeenCalledWith('/api/runs/r1/retry', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-sandwright-csrf': TOKEN },
        body: '{}',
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
      expect(fetch).not.toHaveBeenCalledWith('/api/runs/r1/retry', expect.anything());
    });
  });
});
