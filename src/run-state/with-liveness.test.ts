import { runRecord } from '#/test-support';
import { withLiveness } from './run-record.ts';

const running = runRecord({ status: 'running', pid: 4242 });
const queued = runRecord({ status: 'queued', pid: 4242 });

describe('withLiveness', () => {
  it('marks an active record interrupted when its process is gone', () => {
    expect(withLiveness({ record: running, isAlive: () => false }).status).toBe('interrupted');
    expect(withLiveness({ record: queued, isAlive: () => false }).status).toBe('interrupted');
  });

  it('leaves an active record whose process lives', () => {
    expect(withLiveness({ record: running, isAlive: (pid) => pid === 4242 })).toBe(running);
  });

  it('leaves a finished record, whatever its process', () => {
    const done = runRecord({ status: 'done' });

    expect(withLiveness({ record: done, isAlive: () => false })).toBe(done);
  });
});
