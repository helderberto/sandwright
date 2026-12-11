import { act } from '@testing-library/react';

import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

const offerInstall = () => {
  const prompt = vi.fn(async () => undefined);
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt,
    userChoice: Promise.resolve({ outcome: 'accepted' }),
  });
  act(() => {
    window.dispatchEvent(event);
  });
  return { prompt, event };
};

const installGroup = () => screen.queryByRole('region', { name: 'Install' });

const openHeaderMenu = async (user: ReturnType<typeof render>['user']) => {
  await user.click(screen.getByRole('button', { name: /^Appearance/ }));
  return screen.getByRole('menu');
};

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({})),
  );
  vi.mocked(useRuns).mockReturnValue({
    runs: [makeRun({})],
    connection: 'live',
    receivedAt: null,
  });
  window.localStorage.clear();
  window.history.replaceState(null, '', '/settings?section=devices');
});

describe('installing the app', () => {
  describe('Rendering', () => {
    it('offers no install where the browser offers none', async () => {
      const { user } = render(<App />);

      expect(installGroup()).not.toBeInTheDocument();
      const menu = await openHeaderMenu(user);
      expect(within(menu).queryByRole('menuitem', { name: 'Install app' })).not.toBeInTheDocument();
    });

    it('offers to install in Settings and in the header menu once the browser offers it', async () => {
      const { user } = render(<App />);

      const { event } = offerInstall();

      expect(event.defaultPrevented).toBe(true);
      expect(
        within(screen.getByRole('region', { name: 'Install' })).getByRole('button', {
          name: 'Install app',
        }),
      ).toBeVisible();
      const menu = await openHeaderMenu(user);
      expect(within(menu).getByRole('menuitem', { name: 'Install app' })).toBeVisible();
    });

    it('tells iOS how to add it to the Home Screen', async () => {
      vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
      const { user } = render(<App />);

      expect(
        within(screen.getByRole('region', { name: 'Install' })).getByText(
          /Share, then Add to Home Screen/,
        ),
      ).toBeVisible();
      const menu = await openHeaderMenu(user);
      expect(within(menu).getByText(/Share, then Add to Home Screen/)).toBeVisible();
    });
  });

  describe('User Interactions', () => {
    it('shows the browser prompt from Settings', async () => {
      const { user } = render(<App />);
      const { prompt } = offerInstall();

      await user.click(
        within(screen.getByRole('region', { name: 'Install' })).getByRole('button', {
          name: 'Install app',
        }),
      );

      expect(prompt).toHaveBeenCalledOnce();
    });

    it('shows the browser prompt from the header menu', async () => {
      const { user } = render(<App />);
      const { prompt } = offerInstall();

      const menu = await openHeaderMenu(user);
      await user.click(within(menu).getByRole('menuitem', { name: 'Install app' }));

      expect(prompt).toHaveBeenCalledOnce();
    });
  });

  describe('Edge Cases', () => {
    it('stops offering once the app is installed', () => {
      render(<App />);
      offerInstall();

      act(() => {
        window.dispatchEvent(new Event('appinstalled'));
      });

      expect(installGroup()).not.toBeInTheDocument();
    });

    it('gives no iOS hint inside the installed app', () => {
      vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
      vi.stubGlobal(
        'matchMedia',
        vi.fn((query: string) => ({
          matches: query === '(display-mode: standalone)',
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        })),
      );
      render(<App />);

      expect(installGroup()).not.toBeInTheDocument();
    });
  });
});
