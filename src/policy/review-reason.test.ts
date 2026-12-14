import { reviewReason } from './review-reason.ts';
import type { PolicyState } from './types.ts';

const valid = (paths: Record<string, 'review' | 'auto'>, tier: 'review' | 'auto' = 'auto') =>
  ({ kind: 'valid', policy: { default: tier, paths } }) satisfies PolicyState;

describe('reviewReason', () => {
  it('is null with no policy file, so nothing changes', () => {
    expect(reviewReason({ state: { kind: 'missing' }, files: ['src/auth/a.ts'] })).toBeNull();
  });

  it('holds a diff that matches a review glob, naming the file and the glob', () => {
    const reason = reviewReason({
      state: valid({ 'src/auth/**': 'review' }),
      files: ['README.md', 'src/auth/login.ts'],
    });

    expect(reason).toContain('src/auth/login.ts');
    expect(reason).toContain('src/auth/**');
    expect(reason?.startsWith('Waiting for a human: ')).toBe(true);
  });

  it('lets a diff with no review path land', () => {
    expect(
      reviewReason({ state: valid({ 'src/auth/**': 'review' }), files: ['src/ui/a.ts'] }),
    ).toBeNull();
  });

  it('lets review win over auto when both match', () => {
    const state = valid({ 'src/**': 'auto', 'src/auth/**': 'review' });

    expect(reviewReason({ state, files: ['src/auth/a.ts'] })).not.toBeNull();
  });

  it('applies the default tier to files no glob matches', () => {
    const state = valid({ 'docs/**': 'auto' }, 'review');

    expect(reviewReason({ state, files: ['docs/a.md'] })).toBeNull();
    expect(reviewReason({ state, files: ['src/a.ts'] })).not.toBeNull();
  });

  it('always holds the policy file and .github/, even when the policy says auto', () => {
    const state = valid({ '**': 'auto', '.sandwright/*': 'auto', '.github/**': 'auto' });

    expect(reviewReason({ state, files: ['.sandwright/policy.json'] })).toContain('policy.json');
    expect(reviewReason({ state, files: ['.github/workflows/ci.yml'] })).toContain('.github');
  });

  it('holds everything when the file is invalid', () => {
    const reason = reviewReason({
      state: { kind: 'invalid', error: 'bad tier' },
      files: ['docs/a.md'],
    });

    expect(reason).toContain('bad tier');
  });
});
