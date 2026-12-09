import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { StuckChains } from './stuck-chains';

describe('StuckChains', () => {
  it('lists each chain the run holds up', () => {
    render(
      <StuckChains run={makeRun({ stops: ['#12 waits on #9, stuck: conflicts with main'] })} />,
    );

    expect(screen.getByText('#12 waits on #9, stuck: conflicts with main')).toBeTruthy();
  });

  it('shows nothing for a run that holds none up', () => {
    render(<StuckChains run={makeRun({})} />);

    expect(screen.queryByRole('list')).toBeNull();
  });
});
