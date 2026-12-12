import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { RunSwitches } from './run-switches';

const handover = {
  from: 'claude-code',
  to: 'codex',
  reason: 'its plan limit resets at 2026-01-10T15:00:00.000Z',
  at: '2026-01-10T10:06:05.000Z',
  afterPass: 2,
};

describe('RunSwitches', () => {
  it('shows each switch: from which agent, to which, after which pass, and why', () => {
    render(<RunSwitches run={makeRun({ agent: 'codex', switches: [handover] })} />);

    const item = screen.getByRole('listitem');
    expect(item).toHaveTextContent('claude-code → codex from pass 3');
    expect(item).toHaveTextContent('its plan limit resets at 2026-01-10T15:00:00.000Z');
  });

  it('lists every switch, in order', () => {
    const last = { ...handover, from: 'codex', to: 'claude-code', afterPass: 4 };

    render(<RunSwitches run={makeRun({ switches: [handover, last] })} />);

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[1]).toHaveTextContent('codex → claude-code from pass 5');
  });

  it('shows nothing for a run that kept its agent', () => {
    const { container } = render(<RunSwitches run={makeRun({})} />);

    expect(container).toBeEmptyDOMElement();
  });
});
