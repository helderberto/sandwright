import { runOrigin } from './run-origin.ts';

const issue = { number: 7, title: 'Fix login' };
const pull = { number: 9, url: 'https://github.com/me/app/pull/9', branch: 'sandwright/x' };
const brief = { issue: null, pull: null };
const fresh = { watch: false, lineage: null, resume: null };
const lineage = (kind: 'retry' | 'continue') => ({ kind, runId: 'sandwright-x-20261205-0930' });

describe('runOrigin', () => {
  it.each([
    ['brief', brief, fresh],
    ['issue', { issue, pull: null }, fresh],
    ['pr', { issue, pull }, fresh],
    ['watch', { issue, pull: null }, { ...fresh, watch: true }],
    ['retry', { issue, pull: null }, { ...fresh, watch: true, lineage: lineage('retry') }],
    ['continue', brief, { ...fresh, lineage: lineage('continue') }],
    ['resume', { issue, pull: null }, { ...fresh, watch: true, resume: { count: 1, gapMs: 0 } }],
  ] as const)('is %s', (origin, job, run) => {
    expect(runOrigin({ job, run })).toBe(origin);
  });
});
