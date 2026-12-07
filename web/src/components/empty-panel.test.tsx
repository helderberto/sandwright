import { render, screen } from '@/test-support/render';

import { EmptyPanel } from './empty-panel';

describe('EmptyPanel', () => {
  it('shows the brand mark in both themes, a heading and one line', () => {
    const { container } = render(<EmptyPanel heading="Nothing here">All quiet.</EmptyPanel>);

    expect(screen.getByRole('heading', { name: 'Nothing here' })).toBeInTheDocument();
    expect(screen.getByText('All quiet.')).toBeInTheDocument();
    expect(container.querySelectorAll('img[alt=""]')).toHaveLength(2);
  });

  it('shows its action when given one', () => {
    render(
      <EmptyPanel heading="Nothing here" action={<button type="button">Do it</button>}>
        All quiet.
      </EmptyPanel>,
    );

    expect(screen.getByRole('button', { name: 'Do it' })).toBeInTheDocument();
  });
});
