import { isMounted, splitMounted } from './vm-mounts.ts';

const mounts = [
  { location: '/work', writable: true },
  { location: '/ro', writable: false },
];

describe('isMounted', () => {
  it('holds a folder and what is inside it', () => {
    expect(isMounted({ path: '/work', mounts })).toBe(true);
    expect(isMounted({ path: '/work/a/b', mounts })).toBe(true);
  });

  it('does not hold a sibling that shares a prefix', () => {
    expect(isMounted({ path: '/workshop', mounts })).toBe(false);
  });

  it('wants a writable mount for a write', () => {
    expect(isMounted({ path: '/ro/x', mounts, writable: true })).toBe(false);
    expect(isMounted({ path: '/work/x', mounts, writable: true })).toBe(true);
  });
});

describe('splitMounted', () => {
  it('keeps what the VM shows and skips the rest', () => {
    expect(splitMounted({ paths: ['/ro/a', '/opt/homebrew/bin'], mounts })).toEqual({
      kept: ['/ro/a'],
      skipped: ['/opt/homebrew/bin'],
    });
  });
});
