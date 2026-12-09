import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { Overlaps } from './overlaps';

describe('Overlaps', () => {
  it('lists each overlap the run has', () => {
    render(<Overlaps run={makeRun({ overlaps: ['src/b.ts also changed by #13'] })} />);

    expect(screen.getByText('src/b.ts also changed by #13')).toBeTruthy();
  });

  it('shows nothing for a run with none', () => {
    render(<Overlaps run={makeRun({})} />);

    expect(screen.queryByRole('list')).toBeNull();
  });
});
