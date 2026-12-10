import { render, screen } from '@/test-support/render';

import { SECTION_LABEL } from './section-label';

describe('SECTION_LABEL', () => {
  it('sets labels in mono, upper case, not in the display face', () => {
    render(<h2 className={SECTION_LABEL}>Counts</h2>);

    expect(screen.getByRole('heading', { name: 'Counts' })).toHaveClass('font-mono', 'uppercase');
  });
});
