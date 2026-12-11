// @vitest-environment jsdom
import { render, screen, within } from '@/test-support/testing-library';

import { SettingsDevices } from './settings-devices';

const iphone = {
  id: 'a1b2c3d4',
  name: 'iPhone',
  pairedAt: '2026-12-01T10:00:00.000Z',
  lastSeenAt: '2026-12-07T09:00:00.000Z',
};

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

// A dashboard that answers each route from what the test sets.
const serve = (routes: Readonly<Record<string, () => Promise<Response>>>) => {
  const fetch = vi.fn((url: string) => routes[url]?.() ?? json({ error: 'Not found' }, 404));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

describe('SettingsDevices', () => {
  describe('Rendering', () => {
    it('lists paired devices, with when each paired and was last seen', async () => {
      serve({ '/api/devices': () => json({ lan: true, devices: [iphone] }) });

      render(<SettingsDevices token="tok" />);

      const row = await screen.findByRole('listitem');
      expect(within(row).getByText('iPhone')).toBeInTheDocument();
      expect(within(row).getByText(/Paired/)).toBeInTheDocument();
      expect(within(row).getByText(/Last seen/)).toBeInTheDocument();
    });

    it('says pairing needs --lan, without it', async () => {
      serve({ '/api/devices': () => json({ lan: false, devices: [] }) });

      render(<SettingsDevices token="tok" />);

      expect(await screen.findByText(/sandwright dashboard --lan/)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Pair a phone' })).not.toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('opens a pairing window, and shows its code and QR code', async () => {
      const fetch = serve({
        '/api/devices': () => json({ lan: true, devices: [] }),
        '/api/pairing': () =>
          json({
            code: '482-913',
            links: ['http://my-mac.local:4477/?pair=482913'],
            qr: '<svg></svg>',
            expiresAt: '2026-12-07T10:05:00.000Z',
          }),
      });
      const { user } = render(<SettingsDevices token="tok" />);

      await user.click(await screen.findByRole('button', { name: 'Pair a phone' }));

      expect(await screen.findByText('482-913')).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'QR code to pair a phone' })).toBeInTheDocument();
      expect(screen.getByText('http://my-mac.local:4477/?pair=482913')).toBeInTheDocument();
      expect(fetch).toHaveBeenCalledWith(
        '/api/pairing',
        expect.objectContaining({
          headers: expect.objectContaining({ 'x-sandwright-csrf': 'tok' }) as unknown,
        }),
      );
    });

    it('copies each pairing address whole, to send it to the phone', async () => {
      const link = 'http://my-mac.local:4477/?pair=482913';
      serve({
        '/api/devices': () => json({ lan: true, devices: [] }),
        '/api/pairing': () =>
          json({ code: '482-913', links: [link], qr: null, expiresAt: '2026-12-07T10:05:00.000Z' }),
      });
      const { user } = render(<SettingsDevices token="tok" />);

      await user.click(await screen.findByRole('button', { name: 'Pair a phone' }));
      await user.click(await screen.findByRole('button', { name: `Copy ${link}` }));

      expect(await navigator.clipboard.readText()).toBe(link);
    });

    it('revokes a device', async () => {
      const state = { devices: [iphone] };
      const fetch = serve({
        '/api/devices': () => json({ lan: true, devices: state.devices }),
        '/api/devices/a1b2c3d4/revoke': () => {
          state.devices = [];
          return json({ ok: true, name: 'iPhone' });
        },
      });
      const { user } = render(<SettingsDevices token="tok" />);

      await user.click(await screen.findByRole('button', { name: 'Revoke iPhone' }));

      expect(await screen.findByText('No paired devices.')).toBeInTheDocument();
      expect(fetch).toHaveBeenCalledWith('/api/devices/a1b2c3d4/revoke', expect.anything());
    });
  });

  describe('Edge Cases', () => {
    it('says why the dashboard refused to open a window', async () => {
      serve({
        '/api/devices': () => json({ lan: true, devices: [] }),
        '/api/pairing': () => json({ error: 'Forbidden' }, 403),
      });
      const { user } = render(<SettingsDevices token="tok" />);

      await user.click(await screen.findByRole('button', { name: 'Pair a phone' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Forbidden');
    });
  });
});
