import { readSettingInput, withSetting } from './set-setting.ts';

const FILE = 'config.json';
const read = (key: string, text: string) => readSettingInput({ file: FILE, key, text });

describe('readSettingInput', () => {
  it('reads text as it is', () => {
    expect(read('branchPrefix', 'ai/')).toBe('ai/');
    expect(read('merge.method', 'rebase')).toBe('rebase');
  });

  it('reads true and false for a flag', () => {
    expect(read('pullRequest.draft', 'true')).toBe(true);
    expect(read('merge.deleteBranch', 'false')).toBe(false);
  });

  it('reads a number for a cap', () => {
    expect(read('agent.maxTurns', '30')).toBe(30);
    expect(read('agent.maxBudgetUsd', '2.5')).toBe(2.5);
  });

  it('reads a list as JSON, or as names split on commas', () => {
    expect(read('pullRequest.labels', '["bot","ai"]')).toEqual(['bot', 'ai']);
    expect(read('pullRequest.labels', 'bot, ai')).toEqual(['bot', 'ai']);
    expect(read('pullRequest.labels', '')).toEqual([]);
  });

  it('reads the extra labels as JSON', () => {
    const labels = [{ name: 'docs', color: 'ededed', description: 'Docs' }];

    expect(read('labels.extra', JSON.stringify(labels))).toEqual(labels);
  });

  it('refuses an unknown key', () => {
    expect(() => read('nope', 'x')).toThrow('Unknown setting "nope"');
  });

  it.each([
    ['merge.method', 'fast', 'config.json: merge.method must be one of squash, merge, rebase'],
    ['pullRequest.draft', 'yes', 'config.json: pullRequest.draft must be true or false'],
    ['branchPrefix', 'ai', 'config.json: branchPrefix must be a folder-like prefix'],
    ['agent.maxTurns', 'many', 'config.json: agent.maxTurns must be a whole number of 1 or more'],
    ['labels.extra', 'docs', 'config.json: labels.extra must be a list'],
  ])('refuses %s %s with the reason', (key, text, reason) => {
    expect(() => read(key, text)).toThrow(reason);
  });
});

describe('withSetting', () => {
  it('sets a top-level key, keeping the rest', () => {
    expect(withSetting({ raw: { skillsDir: 'x' }, key: 'branchPrefix', value: 'ai/' })).toEqual({
      skillsDir: 'x',
      branchPrefix: 'ai/',
    });
  });

  it('sets a nested key, keeping its siblings', () => {
    expect(
      withSetting({ raw: { merge: { method: 'merge' } }, key: 'merge.deleteBranch', value: false }),
    ).toEqual({ merge: { method: 'merge', deleteBranch: false } });
  });

  it('does not change the file it was given', () => {
    const raw = { merge: { method: 'merge' } };

    withSetting({ raw, key: 'merge.method', value: 'rebase' });

    expect(raw).toEqual({ merge: { method: 'merge' } });
  });
});
