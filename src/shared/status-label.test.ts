import { runRecord } from '#/test-support';
import { statusLabel } from './status-label.ts';

describe('statusLabel', () => {
  it.each([
    ['setup', 'running (setting up)'],
    ['working', 'running (working)'],
    ['checking', 'running (checking)'],
    ['reviewing', 'running (reviewing)'],
    ['waiting', 'running (waiting)'],
  ] as const)('names the phase of a running run in %s', (phase, label) => {
    expect(statusLabel(runRecord({ status: 'running', phase }))).toBe(label);
  });

  it('shows a running run from before phases as running', () => {
    expect(statusLabel(runRecord({ status: 'running', phase: null }))).toBe('running');
  });

  it('shows no phase once the run ends', () => {
    expect(statusLabel(runRecord({ status: 'done', phase: 'checking' }))).toBe('done');
  });
});
