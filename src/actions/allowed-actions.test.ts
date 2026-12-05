import { runRecord } from '#/test-support';
import { allowedActions } from './allowed-actions.ts';

const alive = () => true;
const dead = () => false;

describe('allowedActions', () => {
  it.each(['queued', 'running'] as const)(
    'lets a live %s run be stopped, alone or with its batch',
    (status) => {
      expect(allowedActions(runRecord({ status }), alive)).toEqual(['stop', 'stopBatch']);
    },
  );

  it.each(['incomplete', 'failed', 'stopped', 'interrupted'] as const)(
    'lets an unfinished %s run be continued, retried or discarded',
    (status) => {
      expect(allowedActions(runRecord({ status }), alive)).toEqual([
        'continue',
        'retry',
        'discard',
      ]);
    },
  );

  it('reads a running run whose process is gone as interrupted', () => {
    expect(allowedActions(runRecord({ status: 'running' }), dead)).toEqual([
      'continue',
      'retry',
      'discard',
    ]);
  });

  it('offers a done run a retry or a discard, with nothing left to continue', () => {
    expect(allowedActions(runRecord({ status: 'done' }), dead)).toEqual(['retry', 'discard']);
  });
});
