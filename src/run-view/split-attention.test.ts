import { makeRun } from '#/test-support';

import { splitAttention } from './split-attention.ts';

describe('splitAttention', () => {
  const failed = makeRun({ id: 'f', batchId: 'b1', status: 'failed' });
  const done = makeRun({ id: 'd', batchId: 'b1', status: 'done' });
  const stopped = makeRun({ id: 's', batchId: 'b2', status: 'stopped' });

  it('lifts needs-attention runs out of every batch into a top section', () => {
    expect(splitAttention({ runs: [failed, done, stopped], tab: 'all' })).toEqual({
      attention: [failed, stopped],
      batched: [done],
    });
  });

  it('keeps the runs it is given, so project and search apply first', () => {
    expect(splitAttention({ runs: [done], tab: 'all' })).toEqual({
      attention: [],
      batched: [done],
    });
  });

  it('lifts nothing on the Finished tab', () => {
    expect(splitAttention({ runs: [failed, done], tab: 'finished' })).toEqual({
      attention: [],
      batched: [failed, done],
    });
  });
});
