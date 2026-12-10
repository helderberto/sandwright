import { renderToStaticMarkup } from 'react-dom/server';

import { Icon } from './icon';

describe('Icon', () => {
  it('hides itself, draws on a 24 unit grid and follows the text colour', () => {
    const draw = () => renderToStaticMarkup(<Icon name="sandbox" />);

    expect(draw()).toContain('aria-hidden="true"');
    expect(draw()).toContain('viewBox="0 0 24 24"');
    expect(draw()).toContain('stroke="currentColor"');
  });

  it('uses the heavier stroke at 16px', () => {
    expect(renderToStaticMarkup(<Icon name="merged" size={16} />)).toContain('stroke-width="1.75"');
    expect(renderToStaticMarkup(<Icon name="merged" size={24} />)).toContain('stroke-width="1.5"');
  });

  it('marks only the live part with the accent classes', () => {
    expect(renderToStaticMarkup(<Icon name="running" />)).toContain('class="af"');
    expect(renderToStaticMarkup(<Icon name="queued" />)).not.toContain('class="af"');
  });
});
