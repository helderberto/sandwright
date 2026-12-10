import { render, screen, within } from '@/test-support/render';

import { AccessRefusals } from './access-refusals';

describe('AccessRefusals', () => {
  describe('Rendering', () => {
    it('lists refusals newest first with reason, identity and peer', () => {
      render(
        <AccessRefusals
          refusals={[
            {
              at: '2026-12-09T10:00:00.000Z',
              kind: 'refused',
              reason: 'no identity',
              peer: '203.0.113.9',
            },
            {
              at: '2026-12-09T10:05:00.000Z',
              kind: 'refused',
              reason: 'identity off the list',
              login: 'friend@example.com',
              peer: '203.0.113.7',
            },
          ]}
        />,
      );

      const items = within(
        screen.getByRole('list', { name: 'Refused remote requests' }),
      ).getAllByRole('listitem');
      expect(items[0]).toHaveTextContent(
        'identity off the list · friend@example.com · 203.0.113.7',
      );
      expect(items[1]).toHaveTextContent('no identity · 203.0.113.9');
    });

    it('shows nothing without refusals, and ignores pairings', () => {
      render(
        <AccessRefusals
          refusals={[{ at: '2026-12-09T10:00:00.000Z', kind: 'paired', login: 'you@example.com' }]}
        />,
      );

      expect(screen.queryByText('Remote access refused')).not.toBeInTheDocument();
    });
  });
});
