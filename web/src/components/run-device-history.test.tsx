import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { RunDeviceHistory } from './run-device-history';

const now = Date.parse('2026-01-10T10:15:00.000Z');

const action = (kind: 'continue' | 'retry' | 'resolve' | 'stop') => ({
  runId: 'run-1',
  action: kind,
  device: 'iPhone',
  at: '2026-01-10T10:10:00.000Z',
});

describe('RunDeviceHistory', () => {
  describe('Rendering', () => {
    it.each([
      ['continue', 'Continued from iPhone'],
      ['retry', 'Retried from iPhone'],
      ['resolve', 'Resolved from iPhone'],
      ['stop', 'Stopped from iPhone'],
    ] as const)('says a %s came from the device', (kind, text) => {
      render(<RunDeviceHistory run={makeRun({ deviceActions: [action(kind)] })} now={now} />);

      expect(screen.getByText(text)).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('shows nothing when no device acted on the run', () => {
      render(<RunDeviceHistory run={makeRun({})} now={now} />);

      expect(screen.queryByText(/from/)).toBeNull();
    });
  });
});
