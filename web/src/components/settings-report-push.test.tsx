import { render, screen, waitFor } from '@/test-support/testing-library';

import { SettingsReportPush } from './settings-report-push';

const subscription = {
  toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: {} }),
  unsubscribe: vi.fn(async () => true),
};

const withPush = (existing: typeof subscription | null) => {
  const registration = {
    pushManager: {
      getSubscription: vi.fn(async () => existing),
      subscribe: vi.fn(async () => subscription),
    },
  };
  vi.stubGlobal('PushManager', vi.fn());
  vi.stubGlobal('navigator', {
    ...navigator,
    serviceWorker: { ready: Promise.resolve(registration) },
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      String(url) === '/api/push/key' ? Response.json({ publicKey: 'BAEC' }) : Response.json({}),
    ),
  );
  return registration;
};

describe('SettingsReportPush', () => {
  describe('Rendering', () => {
    it('shows nothing where the browser has no push', () => {
      vi.stubGlobal('navigator', { ...navigator, serviceWorker: undefined });
      Reflect.deleteProperty(window, 'PushManager');
      render(<SettingsReportPush />);

      expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    });

    it('shows the switch on when this browser is subscribed', async () => {
      withPush(subscription);
      render(<SettingsReportPush />);

      await waitFor(() => {
        expect(screen.getByRole('switch', { name: 'Morning report on this device' })).toBeChecked();
      });
    });
  });

  describe('User Interactions', () => {
    it('subscribes when switched on', async () => {
      const registration = withPush(null);
      const { user } = render(<SettingsReportPush />);

      await user.click(
        await screen.findByRole('switch', { name: 'Morning report on this device' }),
      );

      await waitFor(() => {
        expect(screen.getByRole('switch')).toBeChecked();
      });
      expect(registration.pushManager.subscribe).toHaveBeenCalled();
    });
  });
});
