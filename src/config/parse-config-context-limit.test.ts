import { parseMachineConfig } from './parse-config.ts';
import { parseProjectConfig } from './parse-project-config.ts';

describe('contextLimit in either config', () => {
  it.each([
    [200000, { tokens: 200000 }],
    ['70%', { percent: 70 }],
    ['100%', { percent: 100 }],
  ])('reads %j', (contextLimit, limit) => {
    expect(parseMachineConfig({ defaults: { contextLimit } }).defaults.contextLimit).toEqual(limit);
    expect(parseProjectConfig({ defaults: { contextLimit } }).defaults.contextLimit).toEqual(limit);
  });

  it.each([0, -1000, '0%', '-5%', '101%'])('refuses %j', (contextLimit) => {
    expect(() => parseMachineConfig({ defaults: { contextLimit } })).toThrow(
      'config.json: defaults.contextLimit must be a token count',
    );
  });

  it('leaves it off when unset', () => {
    expect(parseMachineConfig({ defaults: {} }).defaults).not.toHaveProperty('contextLimit');
  });
});
