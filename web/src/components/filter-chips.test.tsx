import { render, screen } from '@/test-support/testing-library';

import { FilterChips } from './filter-chips';

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
];

describe('FilterChips', () => {
  it('marks the chosen chip, and picks another', async () => {
    const onPick = vi.fn();
    const { user } = render(
      <FilterChips
        label="Project"
        all="All projects"
        options={OPTIONS}
        value="a"
        onPick={onPick}
      />,
    );

    expect(screen.getByRole('button', { name: 'Alpha' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'All projects' }));

    expect(onPick).toHaveBeenCalledWith(null);
  });

  it('hides itself with one option or none to choose from', () => {
    const { container } = render(
      <FilterChips
        label="Project"
        all="All"
        options={OPTIONS.slice(0, 1)}
        value={null}
        onPick={vi.fn()}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
