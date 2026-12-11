// @vitest-environment jsdom
import { render, screen } from '@/test-support/testing-library';

import { PairDevice } from './pair-device';

const answer = (status: number) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify({}), { status }));

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
  );
});

describe('PairDevice', () => {
  describe('Rendering', () => {
    it('asks for the code, with a name filled from the browser', () => {
      render(<PairDevice onPaired={vi.fn()} />);

      expect(screen.getByRole('heading', { name: 'Pair this device' })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Pairing code' })).toHaveValue('');
      expect(screen.getByRole('textbox', { name: 'Device name' })).toHaveValue('iPhone');
      expect(screen.getByText('sandwright dashboard pair')).toBeInTheDocument();
    });

    it('fills the code a QR code carried', () => {
      window.history.replaceState(null, '', '/?pair=482913');

      render(<PairDevice onPaired={vi.fn()} />);

      expect(screen.getByRole('textbox', { name: 'Pairing code' })).toHaveValue('482-913');
    });
  });

  describe('User Interactions', () => {
    it('adds the dash while the digits are typed', async () => {
      const { user } = render(<PairDevice onPaired={vi.fn()} />);

      await user.type(screen.getByRole('textbox', { name: 'Pairing code' }), '718857');

      expect(screen.getByRole('textbox', { name: 'Pairing code' })).toHaveValue('718-857');
    });

    it('pairs with the right code', async () => {
      const fetch = answer(200);
      vi.stubGlobal('fetch', fetch);
      const onPaired = vi.fn();
      const { user } = render(<PairDevice onPaired={onPaired} />);

      await user.type(screen.getByRole('textbox', { name: 'Pairing code' }), '482913');
      await user.clear(screen.getByRole('textbox', { name: 'Device name' }));
      await user.type(screen.getByRole('textbox', { name: 'Device name' }), 'My phone');
      await user.click(screen.getByRole('button', { name: 'Pair' }));

      expect(onPaired).toHaveBeenCalledOnce();
      expect(fetch).toHaveBeenCalledWith(
        '/api/pair',
        expect.objectContaining({ body: '{"code":"482913","name":"My phone"}' }),
      );
    });

    it('says a wrong code is wrong, and keeps the form', async () => {
      vi.stubGlobal('fetch', answer(401));
      const onPaired = vi.fn();
      const { user } = render(<PairDevice onPaired={onPaired} />);

      await user.type(screen.getByRole('textbox', { name: 'Pairing code' }), '000000');
      await user.click(screen.getByRole('button', { name: 'Pair' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('That code is wrong');
      expect(onPaired).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Pair' })).toBeEnabled();
    });

    it('says when no pairing window is open', async () => {
      vi.stubGlobal('fetch', answer(410));
      const { user } = render(<PairDevice onPaired={vi.fn()} />);

      await user.type(screen.getByRole('textbox', { name: 'Pairing code' }), '482913');
      await user.click(screen.getByRole('button', { name: 'Pair' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'No pairing window is open. Open a new one on the machine, and use its new code.',
      );
    });
  });

  describe('Edge Cases', () => {
    it('says when the dashboard is out of reach', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
      const { user } = render(<PairDevice onPaired={vi.fn()} />);

      await user.type(screen.getByRole('textbox', { name: 'Pairing code' }), '482913');
      await user.click(screen.getByRole('button', { name: 'Pair' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Can’t reach the dashboard');
    });
  });
});
