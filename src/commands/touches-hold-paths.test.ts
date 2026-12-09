import { touchesHoldPaths } from './touches-hold-paths.ts';

describe('touchesHoldPaths', () => {
  it('is true for a file under a held folder, or a held file', () => {
    expect(touchesHoldPaths({ files: ['src/auth/login.ts'], holdPaths: ['src/auth'] })).toBe(true);
    expect(touchesHoldPaths({ files: ['db/schema.sql'], holdPaths: ['db/schema.sql'] })).toBe(true);
  });

  it('ignores a folder that only shares a prefix, and a trailing slash', () => {
    expect(touchesHoldPaths({ files: ['src/authors/a.ts'], holdPaths: ['src/auth'] })).toBe(false);
    expect(touchesHoldPaths({ files: ['src/auth/a.ts'], holdPaths: ['src/auth/'] })).toBe(true);
  });

  it('is false with nothing held', () => {
    expect(touchesHoldPaths({ files: ['a.ts'], holdPaths: [] })).toBe(false);
  });
});
