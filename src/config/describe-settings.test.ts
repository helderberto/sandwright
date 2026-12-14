import { describeSettings, findSetting } from './describe-settings.ts';

describe('describeSettings', () => {
  const rows = describeSettings({
    machine: { branchPrefix: 'ai/', 'merge.method': 'merge' },
    project: { 'merge.method': 'rebase' },
  });
  const row = (key: string) => rows.find((entry) => entry.key === key);

  it('lists every setting once', () => {
    expect(rows.map(({ key }) => key)).toEqual([
      'branchPrefix',
      'pullRequest.labels',
      'pullRequest.draft',
      'pullRequest.title',
      'merge.method',
      'merge.deleteBranch',
      'labels.extra',
      'network.allow',
      'network.mode',
      'sandbox.mach.register',
      'sandbox.mach.lookup',
      'sandbox.iokit',
      'preflight.ignoreChecks',
      'agent.maxTurns',
      'agent.maxBudgetUsd',
      'lessons.enabled',
      'lessons.file',
      'routes',
      'escalate',
      'stacks',
    ]);
  });

  it('says where each value comes from', () => {
    expect(row('merge.deleteBranch')).toMatchObject({ value: true, source: 'default' });
    expect(row('branchPrefix')).toMatchObject({ value: 'ai/', source: 'machine file' });
    expect(row('merge.method')).toMatchObject({ value: 'rebase', source: 'project file' });
  });
});

describe('findSetting', () => {
  it('finds a setting by its key', () => {
    expect(findSetting('merge.method').kind).toBe('choice');
  });

  it('refuses an unknown key, listing the keys', () => {
    expect(() => findSetting('merge.sqaush')).toThrow(
      'Unknown setting "merge.sqaush". Settings: branchPrefix, pullRequest.labels',
    );
  });
});
