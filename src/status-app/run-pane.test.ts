import { createElement as h } from 'react';
import { render } from 'ink-testing-library';

import { makeRun } from '#/test-support';

import { RunPane } from './run-pane.ts';

const frame = (run: ReturnType<typeof makeRun>) => {
  const { lastFrame, unmount } = render(h(RunPane, { run, color: false }));
  const text = lastFrame() ?? '';
  unmount();
  return text;
};

describe('RunPane', () => {
  it('shows the run title, status, branch and error', () => {
    const run = makeRun({ issue: { number: 7, title: 'Login' }, status: 'failed', error: 'Boom' });

    expect(frame(run)).toMatch(/#7 Login\n✗ failed · \w{6} · sandwright\/dark-mode[\s\S]*Boom/);
  });

  it('leaves out the error line without one', () => {
    expect(frame(makeRun({ status: 'done' })).split('\n')).toHaveLength(3);
  });
});
