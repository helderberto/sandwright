import { runRecord } from '#/test-support';
import { sampleLog } from './sample-log.ts';

describe('sampleLog', () => {
  it('is empty for a run that never started', () => {
    expect(sampleLog(runRecord({ startedAt: null, status: 'queued' }))).toBe('');
  });

  it('ends a running run inside its check', () => {
    expect(sampleLog(runRecord({ status: 'running' }))).toMatch(/sandwright: check: npm test\n$/);
  });

  it('starts with the run and ends a finished run on its last line', () => {
    const log = sampleLog(runRecord({ status: 'done', name: 'fix-cart' }));
    expect(log).toMatch(/^--- Run started: fix-cart ---\n/);
    expect(log).toMatch(/sandwright: exit 0: npm run lint\n$/);
  });
});
