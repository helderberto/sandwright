import { render, screen } from '@/test-support/render';

import { OriginFilter } from './origin-filter';

describe('OriginFilter', () => {
  it('offers every origin, with all of them first', () => {
    render(<OriginFilter value={null} onChange={() => {}} />);

    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'All origins',
      'Issue',
      'Brief',
      'PR',
      'Watch',
      'Retry',
      'Continue',
      'Resume',
    ]);
  });

  it('picks an origin, and all of them again', async () => {
    const onChange = vi.fn();
    const { user } = render(<OriginFilter value="watch" onChange={onChange} />);

    await user.selectOptions(screen.getByLabelText('Origin'), 'Retry');
    await user.selectOptions(screen.getByLabelText('Origin'), 'All origins');

    expect(onChange.mock.calls).toEqual([['retry'], [null]]);
  });
});
