import { shortRunId } from './short-run-id.ts';

describe('shortRunId', () => {
  it('is 6 lowercase letters or digits', () => {
    expect(shortRunId('sandwright-fix-login-20261205-0930')).toMatch(/^[a-z0-9]{6}$/);
  });

  it('is the same for the same run', () => {
    expect(shortRunId('sandwright-fix-login-20261205-0930')).toBe(
      shortRunId('sandwright-fix-login-20261205-0930'),
    );
  });

  it('differs across runs', () => {
    const ids = Array.from({ length: 200 }, (_, i) => `sandwright-task-${i}-20261205-0930`);

    expect(new Set(ids.map(shortRunId)).size).toBe(ids.length);
  });
});
