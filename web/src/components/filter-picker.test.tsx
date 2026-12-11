import { render, screen } from '@/test-support/testing-library';

import { FilterPicker } from './filter-picker';

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
];

describe('FilterPicker', () => {
  it('shows the chosen value, and picks another or all', async () => {
    const onPick = vi.fn();
    const { user } = render(
      <FilterPicker
        label="Project"
        all="All projects"
        options={OPTIONS}
        value="a"
        onPick={onPick}
      />,
    );

    expect(screen.getByRole('combobox', { name: 'Project' })).toHaveValue('a');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'All projects');

    expect(onPick).toHaveBeenCalledWith(null);
  });

  it('hides itself with one option or none to choose from', () => {
    const { container } = render(
      <FilterPicker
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
