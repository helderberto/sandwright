import { parseDiff } from './parse-diff.ts';

const diff = {
  files: [
    { path: 'src/login.ts', added: 12, removed: 3 },
    { path: 'logo.png', added: 0, removed: 0 },
  ],
  added: 12,
  removed: 3,
  compareUrl: null,
};

describe('parseDiff', () => {
  it('reads a diff summary', () => {
    expect(parseDiff(diff)).toEqual(diff);
  });

  it('keeps a compare link', () => {
    const linked = { ...diff, compareUrl: 'https://github.com/me/app/compare/main...b' };

    expect(parseDiff(linked)).toEqual(linked);
  });

  it('drops a malformed file', () => {
    expect(parseDiff({ ...diff, files: [...diff.files, { path: 3 }] })).toEqual(diff);
  });

  it('reads anything else as none', () => {
    expect(parseDiff(undefined)).toBeNull();
    expect(parseDiff({ ...diff, added: '12' })).toBeNull();
    expect(parseDiff({ ...diff, files: 'src/login.ts' })).toBeNull();
  });
});
