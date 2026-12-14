import { parsePolicy } from './parse-policy.ts';

describe('parsePolicy', () => {
  it('reads path globs and their tiers, with auto as the default', () => {
    expect(parsePolicy('{"paths":{"src/auth/**":"review","docs/**":"auto"}}')).toEqual({
      kind: 'valid',
      policy: { default: 'auto', paths: { 'src/auth/**': 'review', 'docs/**': 'auto' } },
    });
  });

  it('takes a default tier', () => {
    expect(parsePolicy('{"default":"review","paths":{}}')).toMatchObject({
      kind: 'valid',
      policy: { default: 'review' },
    });
  });

  it('is invalid for text that is not JSON', () => {
    expect(parsePolicy('paths: {')).toMatchObject({ kind: 'invalid' });
  });

  it('is invalid for an unknown tier, and names it', () => {
    const state = parsePolicy('{"paths":{"src/**":"yolo"}}');

    expect(state).toMatchObject({ kind: 'invalid' });
    expect(state.kind === 'invalid' && state.error).toContain('src/**');
  });

  it('is invalid for an unknown key, a missing paths, or an empty or escaping glob', () => {
    expect(parsePolicy('{"paths":{},"extra":1}').kind).toBe('invalid');
    expect(parsePolicy('{}').kind).toBe('invalid');
    expect(parsePolicy('{"paths":{"":"review"}}').kind).toBe('invalid');
    expect(parsePolicy('{"paths":{"../x":"review"}}').kind).toBe('invalid');
    expect(parsePolicy('{"paths":{"/etc/**":"review"}}').kind).toBe('invalid');
  });
});
