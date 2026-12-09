import { DEFAULT_LABEL_NAMES } from '#/labels';
import { parseProjectConfig } from './parse-project-config.ts';

describe('parseProjectConfig labels', () => {
  it('maps a role to the name the repo already uses', () => {
    expect(parseProjectConfig({ labels: { ready: 'ai', area: 'scope:' } }).labels).toEqual({
      ...DEFAULT_LABEL_NAMES,
      ready: 'ai',
      area: 'scope:',
    });
  });

  it('refuses a label role it does not know, or a name that is not text', () => {
    expect(() => parseProjectConfig({ labels: { urgent: 'x' } })).toThrow('unknown key "urgent"');
    expect(() => parseProjectConfig({ labels: { ready: 1 } })).toThrow(
      'labels.ready must be a non-empty string',
    );
  });
});
