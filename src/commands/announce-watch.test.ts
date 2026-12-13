import { announceWatch } from './announce-watch.ts';

describe('announceWatch', () => {
  it('says how often a watch checks and how to stop it', () => {
    const log = vi.fn();

    announceWatch({ stamp: '20261213-1', pollMs: 300_000, log });

    expect(log).toHaveBeenCalledWith(
      'watch  batch: 20261213-1  checks every 5m for ready issues, until Ctrl-C or sandwright stop --batch 20261213-1',
    );
  });
});
