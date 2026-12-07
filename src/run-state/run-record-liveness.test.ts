import { runRecord } from '#/test-support';
import { withLiveness } from './run-record.ts';

const running = runRecord({ status: 'running', finishedAt: null, commits: null });

describe('withLiveness', () => {
  it.each(['queued', 'running', 'paused'] as const)(
    'marks a %s record interrupted when its process is gone',
    (status) => {
      const record = { ...running, status };

      expect(withLiveness({ record, isAlive: () => false }).status).toBe('interrupted');
    },
  );

  it('leaves an active record whose process lives', () => {
    expect(withLiveness({ record: running, isAlive: (pid) => pid === 4242 })).toBe(running);
  });

  it('leaves a finished record, whatever its process', () => {
    const done = { ...running, status: 'done' as const };

    expect(withLiveness({ record: done, isAlive: () => false })).toBe(done);
  });
});
