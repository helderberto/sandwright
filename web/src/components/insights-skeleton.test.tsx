import { render, screen } from '@/test-support/testing-library';

import { InsightsSkeleton } from './insights-skeleton';

describe('InsightsSkeleton', () => {
  it('holds the page: back link, title and filter, four tiles, then the table', () => {
    render(<InsightsSkeleton />);

    expect(screen.getByRole('status', { name: 'Loading insights' })).toBeInTheDocument();
    expect(
      [...screen.getByRole('main').querySelectorAll('[data-skeleton]')].map((node) =>
        node.getAttribute('data-skeleton'),
      ),
    ).toEqual(['back', 'title', 'filter', 'tiles', 'table']);
    expect(
      screen.getByRole('main').querySelector('[data-skeleton="tiles"]')?.children,
    ).toHaveLength(4);
  });
});
