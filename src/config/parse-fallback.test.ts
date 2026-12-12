import { parseMachineConfig } from './parse-config.ts';
import { parseProjectConfig } from './parse-project-config.ts';

describe('the fallback chain in either config', () => {
  it('reads agents, fallbackAfter and fallbackOnBlocked', () => {
    const defaults = {
      agents: ['claude-code', 'codex'],
      fallbackAfter: '1h',
      fallbackOnBlocked: true,
    };
    const read = {
      agents: ['claude-code', 'codex'],
      fallbackAfterMs: 3_600_000,
      fallbackOnBlocked: true,
    };

    expect(parseMachineConfig({ defaults }).defaults).toEqual(read);
    expect(parseProjectConfig({ defaults }).defaults).toEqual(read);
  });

  it('leaves the chain off when unset', () => {
    expect(parseMachineConfig({ defaults: {} }).defaults).toEqual({});
  });

  it.each([
    ['a list', 'codex'],
    ['a list', []],
    ['agents it knows', ['claude-code', 'robot']],
    ['each agent once', ['codex', 'codex']],
  ])('refuses agents that are not %s', (_, agents) => {
    expect(() => parseMachineConfig({ defaults: { agents } })).toThrow('defaults.agents');
  });

  it('refuses a fallbackAfter that is no duration', () => {
    expect(() => parseMachineConfig({ defaults: { fallbackAfter: 'soon' } })).toThrow(
      'Invalid duration',
    );
  });
});
