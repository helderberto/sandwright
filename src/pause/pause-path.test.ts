import { pausePath } from './pause-path.ts';

const token = (end: string) => ['sk', 'ant', 'oat01', end.repeat(24)].join('-');

describe('pausePath', () => {
  it('names one file per agent and login, without the token in it', () => {
    const path = pausePath({ dir: '/state/pauses', agent: 'claude', login: token('a') });

    expect(path).toMatch(/^\/state\/pauses\/claude-[0-9a-f]{12}\.json$/);
    expect(path).not.toContain('aaaa');
    expect(pausePath({ dir: '/state/pauses', agent: 'claude', login: token('a') })).toBe(path);
    expect(pausePath({ dir: '/state/pauses', agent: 'claude', login: token('b') })).not.toBe(path);
  });
});
