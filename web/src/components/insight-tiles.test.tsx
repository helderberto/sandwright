import { insightValues } from '@/lib/insight-values';
import { render, screen } from '@/test-support/testing-library';

import { InsightTiles } from './insight-tiles';

const values = insightValues({ finished: 2, merged: 1, costUsd: 3, rework: 1, firstTry: 1 });

describe('InsightTiles', () => {
  it('links each number to its runs, in the chosen project', () => {
    render(
      <InsightTiles
        values={values}
        query={{ project: '/repo', show: null, agent: 'a', model: 'm' }}
      />,
    );

    expect(screen.getByRole('link', { name: /^Rework passes/ })).toHaveAttribute(
      'href',
      '/insights?project=%2Frepo&show=rework',
    );
  });

  it('marks the open number', () => {
    render(
      <InsightTiles
        values={values}
        query={{ project: null, show: 'cost', agent: null, model: null }}
      />,
    );

    expect(screen.getByRole('link', { name: /^Cost per merged PR/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });
});
