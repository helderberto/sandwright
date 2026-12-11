import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { RunsOverview } from './runs-overview';

const props = {
  runs: [makeRun({ repo: '/w/app', status: 'done' })],
  projectRuns: [makeRun({ repo: '/w/app', status: 'done' })],
  project: '/w/app',
  machine: { watches: [], queues: [] },
  now: Date.parse('2026-01-10T10:00:00.000Z'),
  choice: { value: '24h', change: vi.fn() },
  onOpen: vi.fn(),
} as const;

describe('RunsOverview', () => {
  it("heads the list with the chosen project's overview", () => {
    render(<RunsOverview blocked={false} {...props} />);

    expect(screen.getByRole('region', { name: 'Project overview' })).toBeInTheDocument();
  });

  it('says the server is out of reach in its place when the runs cannot load', () => {
    render(<RunsOverview blocked {...props} />);

    expect(screen.getByText('Can’t reach the dashboard server')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Project overview' })).toBeNull();
  });
});
