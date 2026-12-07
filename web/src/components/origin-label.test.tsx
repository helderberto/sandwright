import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { OriginLabel } from './origin-label';

describe('OriginLabel', () => {
  it('names what started the run', () => {
    render(<OriginLabel run={makeRun({ origin: 'watch' })} />);

    expect(screen.getByTitle('Origin: Watch')).toHaveTextContent('Watch');
  });

  it('renders nothing for an old run without an origin', () => {
    const { container } = render(<OriginLabel run={makeRun({ origin: null })} />);

    expect(container).toBeEmptyDOMElement();
  });
});
