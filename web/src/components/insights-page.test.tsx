import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

import { InsightsPage } from './insights-page';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-01-10T20:00:00.000Z') });
  window.history.replaceState(null, '', '/insights');
});

describe('InsightsPage', () => {
  it('holds the page shape until the runs arrive', () => {
    render(<InsightsPage runs={null} />);

    expect(screen.getByRole('status', { name: 'Loading insights' })).toBeInTheDocument();
  });

  it('counts only the chosen project', () => {
    window.history.replaceState(null, '', '/insights?project=%2Fb');
    const startedAt = '2026-01-10T10:00:00.000Z';
    render(
      <InsightsPage
        runs={[
          makeRun({ id: 'a', repo: '/a', status: 'done', startedAt }),
          makeRun({ id: 'b', repo: '/b', status: 'failed', startedAt }),
        ]}
      />,
    );

    expect(screen.getByRole('combobox', { name: 'Project' })).toHaveValue('/b');
    expect(screen.getByRole('link', { name: /^Merged0%/ })).toHaveTextContent('0 of 1 runs');
  });
});
