import { parseMachineConfig } from './parse-config.ts';
import { parseProjectConfig } from './parse-project-config.ts';

describe('settings in the machine file', () => {
  it('reads them', () => {
    const config = parseMachineConfig({ branchPrefix: 'ai/', merge: { method: 'rebase' } });
    expect(config.settings).toEqual({ branchPrefix: 'ai/', 'merge.method': 'rebase' });
  });

  it('keeps defaults.merge a boolean beside merge.method', () => {
    const config = parseMachineConfig({ defaults: { merge: false }, merge: { method: 'merge' } });
    expect(config.defaults.merge).toBe(false);
    expect(config.settings).toEqual({ 'merge.method': 'merge' });
  });

  it('refuses a bad value with the file and the key', () => {
    expect(() => parseMachineConfig({ merge: { method: 'fast' } })).toThrow(
      'config.json: merge.method must be one of squash, merge, rebase',
    );
  });

  it('refuses label roles, which belong to the project file', () => {
    expect(() => parseMachineConfig({ labels: { ready: 'go' } })).toThrow('unknown key "ready"');
  });
});

describe('settings in the project file', () => {
  it('reads them beside the label roles', () => {
    const config = parseProjectConfig({
      branchPrefix: 'bot/',
      pullRequest: { draft: true },
      labels: { ready: 'go', extra: [{ name: 'docs', color: 'ededed', description: '' }] },
    });
    expect(config.settings).toEqual({
      branchPrefix: 'bot/',
      'pullRequest.draft': true,
      'labels.extra': [{ name: 'docs', color: 'ededed', description: '' }],
    });
    expect(config.labels.ready).toBe('go');
  });

  it('refuses a bad value', () => {
    expect(() => parseProjectConfig({ pullRequest: { draft: 'yes' } })).toThrow(
      '.sandwright/config.json: pullRequest.draft must be true or false',
    );
  });
});
