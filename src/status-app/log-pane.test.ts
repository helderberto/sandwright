import { createElement as h } from 'react';
import { render } from 'ink-testing-library';

import { LogPane } from './log-pane.ts';

const frame = (props: Parameters<typeof LogPane>[0]) => {
  const { lastFrame, unmount } = render(h(LogPane, props));
  const text = lastFrame() ?? '';
  unmount();
  return text;
};

describe('LogPane', () => {
  it('shows the rows in view from logTop', () => {
    const rows = Array.from({ length: 30 }, (_, i) => `row ${i}`);
    const text = frame({ rows, follow: false, logTop: 5 });

    expect(text.split('\n')).toEqual(['', 'Log', ...rows.slice(5, 17)]);
  });

  it('says when it follows', () => {
    expect(frame({ rows: ['a'], follow: true, logTop: 0 })).toContain('Log · following');
  });

  it('says so without a log', () => {
    expect(frame({ rows: [], follow: false, logTop: 0 })).toContain('No log yet.');
  });
});
