import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

import { RunsBehind } from './runs-behind';

const batch = { merge: true } as never;
const runs = [
  makeRun({ id: 'a', name: 'one.md', status: 'done', batch, agent: 'x', model: 'm' }),
  makeRun({ id: 'b', name: 'two.md', status: 'done', batch, agent: 'y', model: 'm' }),
  makeRun({ id: 'c', name: 'three.md', status: 'failed', agent: 'x', model: 'm' }),
];

describe('RunsBehind', () => {
  it('lists the runs a number counts for its agent and model, each opening its page', () => {
    render(
      <RunsBehind
        runs={runs}
        metric="merged"
        query={{ project: null, show: 'merged', agent: 'x', model: 'm' }}
      />,
    );

    expect(screen.getByRole('link', { name: /one\.md/ })).toHaveAttribute('href', '/runs/a');
    expect(screen.queryByText('two.md')).toBeNull();
    expect(screen.queryByText('three.md')).toBeNull();
  });

  it('takes focus, and closes back to the page', () => {
    render(
      <RunsBehind
        runs={runs}
        metric="merged"
        query={{ project: '/repo', show: 'merged', agent: null, model: null }}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Runs behind Merged' })).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Close' })).toHaveAttribute(
      'href',
      '/insights?project=%2Frepo',
    );
  });

  it('says so when no run is behind it', () => {
    render(
      <RunsBehind
        runs={runs}
        metric="rework"
        query={{ project: null, show: 'rework', agent: null, model: null }}
      />,
    );

    expect(screen.getByText('No runs')).toBeInTheDocument();
  });
});
