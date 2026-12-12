import { render, screen, within } from '@/test-support/testing-library';

import { InsightsTable } from './insights-table';

const row = {
  agent: 'agent-a',
  model: 'model-1',
  finished: 4,
  merged: 2,
  costUsd: 8,
  rework: 3,
  firstTry: 1,
};
const query = { project: null, show: null, agent: null, model: null };

describe('InsightsTable', () => {
  it('shows a row per agent and model with its numbers', () => {
    render(<InsightsTable rows={[row]} query={query} />);

    const cells = within(screen.getByRole('table', { name: 'By agent and model' })).getAllByRole(
      'row',
    );
    expect(cells[1]).toHaveTextContent(/agent-a\s*model-1\s*450%\$4\.00350%/);
  });

  it('links each number to the runs of its agent and model', () => {
    render(<InsightsTable rows={[row]} query={query} />);

    expect(
      screen.getByRole('link', { name: 'Cost per merged PR for agent-a model-1: $4.00' }),
    ).toHaveAttribute('href', '/insights?show=cost&agent=agent-a&model=model-1');
  });
});
