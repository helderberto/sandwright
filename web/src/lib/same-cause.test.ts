import { shortRunId } from '#/shared';

import { makeRun } from '@/test-support/make-run';

import { causeKey, groupCommands, sameCauseGroups } from './same-cause';

const failed = (id: string, error: string) =>
  makeRun({ id, status: 'failed', error, allowedActions: ['continue', 'retry', 'discard'] });

describe('causeKey', () => {
  it('ignores ids, paths and numbers', () => {
    expect(
      causeKey(
        'promptArgs missing in /Users/me/code/a/.sandwright/briefs/x.md for sandwright-fix-a-20261206-1200 (exit 1)',
      ),
    ).toBe(
      causeKey(
        'promptArgs missing in /Users/you/b/briefs/y.md for sandwright-add-b-20261206-1300 (exit 2)',
      ),
    );
  });

  it('ignores commit ids and durations', () => {
    expect(causeKey('Timed out after 600000ms at 3f9a2c1d')).toBe(
      causeKey('Timed out after 1200ms at a1b2c3d4e5'),
    );
  });

  it('tells different errors apart', () => {
    expect(causeKey('Timed out after 600000ms')).not.toBe(causeKey('Sandbox failed to start'));
  });
});

describe('sameCauseGroups', () => {
  it('groups runs whose errors match, the largest group first', () => {
    const runs = [
      failed('a', 'Timed out after 10ms'),
      failed('b', 'promptArgs missing for #19'),
      failed('c', 'Timed out after 20ms'),
      failed('d', 'promptArgs missing for #20'),
      failed('e', 'promptArgs missing for #21'),
    ];

    const groups = sameCauseGroups(runs);

    expect(groups.map((group) => group.runs.map((run) => run.id))).toEqual([
      ['b', 'd', 'e'],
      ['a', 'c'],
    ]);
    expect(groups[0]?.error).toBe('promptArgs missing for #19');
  });

  it('leaves out a cause only one run has, and runs with no error', () => {
    const runs = [
      failed('a', 'Sandbox failed'),
      failed('b', 'Timed out'),
      makeRun({ id: 'c', status: 'stopped' }),
      makeRun({ id: 'd', status: 'stopped' }),
    ];

    expect(sameCauseGroups(runs)).toEqual([]);
  });
});

describe('groupCommands', () => {
  it('gives the suggested command of each run, one per line', () => {
    const [group] = sameCauseGroups([failed('a', 'Timed out'), failed('b', 'Timed out')]);

    expect(group === undefined ? '' : groupCommands(group)).toBe(
      `sandwright retry ${shortRunId('a')}\nsandwright retry ${shortRunId('b')}`,
    );
  });
});
