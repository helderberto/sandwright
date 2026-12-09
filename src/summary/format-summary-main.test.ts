import type { MainCheck } from '#/shared';
import { formatSummary } from './format-summary.ts';

const line = (mainCheck: MainCheck) =>
  formatSummary([
    {
      job: { brief: '/w/a.md', branch: 'sandwright/a-s1', issue: null },
      outcome: { commits: 1, completed: true },
      pr: 'https://github.com/o/r/pull/1',
      merge: 'merged',
      mainCheck,
    },
  ])[0];

const failed = { command: 'npm test', output: 'boom' };

describe('formatSummary, main after the merge', () => {
  it('says main was checked and passed', () => {
    expect(line({ passed: true })).toMatch(/merged {2}main checked after merge: passed$/);
  });

  it('names the revert and why', () => {
    expect(line({ passed: false, failed, revert: 'https://github.com/o/r/pull/2' })).toMatch(
      /main checked after merge: failed `npm test`, reverted by https:\/\/github.com\/o\/r\/pull\/2$/,
    );
  });

  it('says a revert failed', () => {
    expect(line({ passed: false, failed, revert: new Error('conflict') })).toMatch(
      /failed `npm test`, not reverted: conflict$/,
    );
  });

  it('reports a person merge instead of reverting it', () => {
    expect(line({ passed: false, failed, held: 'person' })).toMatch(
      /failed `npm test`, a person's merge: not reverted$/,
    );
  });

  it('reports a main that was red already', () => {
    expect(line({ passed: false, failed, held: 'red' })).toMatch(
      /failed `npm test`, main was red before: not reverted$/,
    );
  });
});
