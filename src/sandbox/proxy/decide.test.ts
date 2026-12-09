import { mayReach } from './decide.ts';

describe('mayReach', () => {
  it('enforce allows only listed hosts', () => {
    const policy = { allow: ['a.com', '*.b.com'], mode: 'enforce' } as const;

    expect(mayReach({ policy, host: 'a.com' })).toBe(true);
    expect(mayReach({ policy, host: 'x.b.com' })).toBe(true);
    expect(mayReach({ policy, host: 'evil.com' })).toBe(false);
  });

  it('enforce with an empty list allows nothing', () => {
    expect(mayReach({ policy: { allow: [], mode: 'enforce' }, host: 'a.com' })).toBe(false);
  });

  it('observe allows every host', () => {
    expect(mayReach({ policy: { allow: [], mode: 'observe' }, host: 'evil.com' })).toBe(true);
  });
});
